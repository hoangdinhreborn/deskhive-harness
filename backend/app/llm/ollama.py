from concurrent.futures import ThreadPoolExecutor, TimeoutError as FuturesTimeoutError
import json
import logging
import re
import time
from typing import Any, Dict, List, Optional, Tuple
import httpx
from ollama import Client

from app.config import settings

logger = logging.getLogger(__name__)

client = Client(host=settings.ollama_base_url)


class LLMResponse:
    def __init__(self, raw: str, thought: str = "", content: str = "", elapsed_seconds: float = 0.0):
        self.raw = raw
        self.thought = thought
        self.content = content
        self.elapsed_seconds = elapsed_seconds

    def __repr__(self) -> str:
        return (
            f"LLMResponse(thought_len={len(self.thought)}, "
            f"content_len={len(self.content)}, "
            f"elapsed={self.elapsed_seconds:.2f}s)"
        )


def parse_thinking_and_content(raw_text: str) -> Tuple[str, str]:
    """
    Separates the <think>...</think> reasoning trace (characteristic of DeepSeek-R1 RL reasoning)
    from the final answer content.
    """
    if not raw_text:
        return "", ""

    think_match = re.search(r"<think>(.*?)</think>", raw_text, flags=re.DOTALL)
    if think_match:
        thought = think_match.group(1).strip()
        content = re.sub(r"<think>.*?</think>", "", raw_text, flags=re.DOTALL).strip()
        return thought, content

    # Check for unclosed <think> tag if output was truncated
    if raw_text.startswith("<think>"):
        parts = raw_text.split("</think>", 1)
        if len(parts) == 2:
            return parts[0].replace("<think>", "").strip(), parts[1].strip()
        return raw_text.replace("<think>", "").strip(), ""

    return "", raw_text.strip()


def extract_json_from_response(text: str) -> Optional[Any]:
    """
    Extracts structured JSON from LLM output, handling markdown blocks and reasoning traces.
    """
    _, content = parse_thinking_and_content(text)
    target = content if content else text

    # Try 1: Markdown json code block ```json ... ```
    json_block = re.search(r"```(?:json)?\s*([\[{].*?[\]}])\s*```", target, flags=re.DOTALL)
    if json_block:
        try:
            return json.loads(json_block.group(1).strip())
        except Exception:
            pass

    # Try 2: Find outermost JSON object or list
    json_obj = re.search(r"([\[{].*[\]}])", target, flags=re.DOTALL)
    if json_obj:
        try:
            return json.loads(json_obj.group(1).strip())
        except Exception:
            pass

    # Try 3: Direct parse
    try:
        return json.loads(target)
    except Exception:
        return None


def get_available_local_model() -> Optional[str]:
    """Finds an installed and verified local model in Ollama."""
    try:
        tags = client.list()
        model_list = tags.get("models", [])
        names = []
        for m in model_list:
            n = m.get("model") or m.get("name")
            if n:
                names.append(n)
        for preferred in ["deepseek-r1:8b", "deepseek-r1:1.5b", "qwen2.5:7b", "llama3:8b"]:
            for name in names:
                if preferred in name:
                    return name
        if names:
            return names[0]
    except Exception:
        pass
    return "deepseek-r1:8b"


def call_openai_compatible_api(
    base_url: str,
    api_key: str,
    model: str,
    messages: List[Dict[str, str]],
    temperature: float = 0.6,
    timeout: float = 60.0,
    extra_headers: Optional[Dict[str, str]] = None,
) -> Tuple[str, str, str, float]:
    """
    Calls an OpenAI-compatible API endpoint (Groq Cloud, Gemini API, OpenRouter).
    Returns (raw_text, thought, content, elapsed_seconds).
    """
    url = f"{base_url.rstrip('/')}/chat/completions"
    headers = {
        "Authorization": f"Bearer {api_key.strip()}",
        "Content-Type": "application/json",
    }
    if extra_headers:
        headers.update(extra_headers)

    payload = {
        "model": model,
        "messages": messages,
        "temperature": temperature,
    }

    t0 = time.perf_counter()
    with httpx.Client(timeout=timeout) as client_http:
        resp = client_http.post(url, headers=headers, json=payload)
        resp.raise_for_status()
        data = resp.json()
        raw_text = data.get("choices", [{}])[0].get("message", {}).get("content", "") or ""
        elapsed = time.perf_counter() - t0
        thought, content = parse_thinking_and_content(raw_text)
        return raw_text, thought, content, elapsed


def chat_with_llm(
    message: str,
    system_prompt: Optional[str] = None,
    history: Optional[List[Dict[str, str]]] = None,
    model: Optional[str] = None,
    temperature: float = 0.6,
    *,
    ollama_json_mode: bool = False,
) -> LLMResponse:
    """
    Dispatches prompt to the active LLM provider (Groq Cloud, Gemini API, or Ollama Local)
    with automatic multi-level fallback mechanism and thinking trace extraction.
    """
    messages: List[Dict[str, str]] = []
    if system_prompt:
        messages.append({"role": "system", "content": system_prompt})
    if history:
        messages.extend(history)
    messages.append({"role": "user", "content": message})

    provider = settings.llm_provider.lower().strip()
    use_groq = provider == "groq" or (provider == "auto" and bool(settings.groq_api_key.strip()))
    use_gemini = provider == "gemini" or (provider == "auto" and bool(settings.gemini_api_key.strip()) and not bool(settings.groq_api_key.strip()))

    # --- 1. GROQ CLOUD (Primary) & Fallback Chain ---
    if use_groq and settings.groq_api_key.strip():
        groq_models = [model or settings.groq_model]
        fallback_models = [m.strip() for m in settings.groq_fallback_models.split(",") if m.strip()]
        for fm in fallback_models:
            if fm not in groq_models:
                groq_models.append(fm)

        last_groq_err = None
        for g_model in groq_models:
            try:
                logger.info(f"Đang gửi yêu cầu tới Groq Cloud model '{g_model}'...")
                raw_text, thought, content, elapsed = call_openai_compatible_api(
                    base_url=settings.groq_base_url,
                    api_key=settings.groq_api_key,
                    model=g_model,
                    messages=messages,
                    temperature=temperature,
                    timeout=settings.ollama_timeout,
                )
                logger.info(f"Groq Cloud ('{g_model}') phản hồi thành công trong {elapsed:.2f}s.")
                return LLMResponse(raw=raw_text, thought=thought, content=content, elapsed_seconds=elapsed)
            except Exception as exc:
                last_groq_err = exc
                logger.warning(f"Groq model '{g_model}' gặp sự cố / hết hạn mức: {exc}. Đang chuyển model tiếp theo...")

        # Fallback 1: Google Gemini API
        if settings.gemini_api_key.strip():
            try:
                logger.info(f"Chuyển sang Fallback Google Gemini API ('{settings.gemini_model}')...")
                raw_text, thought, content, elapsed = call_openai_compatible_api(
                    base_url=settings.gemini_base_url,
                    api_key=settings.gemini_api_key,
                    model=settings.gemini_model,
                    messages=messages,
                    temperature=temperature,
                    timeout=settings.ollama_timeout,
                )
                logger.info(f"Gemini API phản hồi thành công trong {elapsed:.2f}s.")
                return LLMResponse(raw=raw_text, thought=thought, content=content, elapsed_seconds=elapsed)
            except Exception as gemini_exc:
                logger.warning(f"Fallback Gemini API thất bại: {gemini_exc}")

        # Fallback 2: OpenRouter Free
        if settings.openrouter_api_key.strip():
            try:
                logger.info(f"Chuyển sang Fallback OpenRouter ('{settings.openrouter_model}')...")
                raw_text, thought, content, elapsed = call_openai_compatible_api(
                    base_url=settings.openrouter_base_url,
                    api_key=settings.openrouter_api_key,
                    model=settings.openrouter_model,
                    messages=messages,
                    temperature=temperature,
                    timeout=settings.ollama_timeout,
                    extra_headers={"HTTP-Referer": "http://localhost:3000", "X-Title": "Office-Agents"},
                )
                return LLMResponse(raw=raw_text, thought=thought, content=content, elapsed_seconds=elapsed)
            except Exception as or_exc:
                logger.warning(f"Fallback OpenRouter thất bại: {or_exc}")

        if provider == "groq" and not settings.ollama_base_url:
            err_msg = f"Lỗi Groq API: {last_groq_err}"
            return LLMResponse(raw=err_msg, thought="", content=err_msg, elapsed_seconds=0.0)

        logger.info("Toàn bộ Cloud LLM đã dùng hết hạn mức. Đang fallback về Ollama Local...")

    # --- 2. GOOGLE GEMINI API (Primary if configured) ---
    elif use_gemini and settings.gemini_api_key.strip():
        try:
            logger.info(f"Đang gửi yêu cầu tới Gemini API model '{settings.gemini_model}'...")
            raw_text, thought, content, elapsed = call_openai_compatible_api(
                base_url=settings.gemini_base_url,
                api_key=settings.gemini_api_key,
                model=settings.gemini_model,
                messages=messages,
                temperature=temperature,
                timeout=settings.ollama_timeout,
            )
            logger.info(f"Gemini API phản hồi thành công trong {elapsed:.2f}s.")
            return LLMResponse(raw=raw_text, thought=thought, content=content, elapsed_seconds=elapsed)
        except Exception as exc:
            logger.warning(f"Gemini API gặp sự cố: {exc}. Fallback về Ollama Local...")

    # --- 3. LOCAL OLLAMA (Default / Ultimate Fallback) ---
    chosen_model = model or settings.ollama_model
    local_client = client
    local_request: Dict[str, Any] = {
        "messages": messages,
        "options": {"temperature": temperature, "num_ctx": 8192},
    }
    if ollama_json_mode:
        local_client = Client(host=settings.ollama_base_url, timeout=settings.ollama_timeout)
        local_request.update(format="json", think=False)

    start_time = time.perf_counter()
    try:
        response = local_client.chat(model=chosen_model, **local_request)
        elapsed = time.perf_counter() - start_time
        raw_text = response["message"]["content"]
        thought, content = parse_thinking_and_content(raw_text)
        return LLMResponse(raw=raw_text, thought=thought, content=content, elapsed_seconds=elapsed)
    except Exception as exc:
        exc_str = str(exc)
        # Check if error is due to unauthorized/cloud/missing model and attempt fallback
        is_model_unavailable = any(
            err in exc_str.lower()
            for err in ["unauthorized", "not found", "status code: 401", "status code: 403", "status code: 404", "does not exist", "pull model"]
        )
        if is_model_unavailable:
            fallback = get_available_local_model()
            if fallback and fallback != chosen_model:
                logger.warning(
                    f"Mô hình '{chosen_model}' không thể truy cập ({exc_str}). "
                    f"Tự động chuyển đổi sang mô hình Local có sẵn: '{fallback}'"
                )
                try:
                    fb_resp = local_client.chat(model=fallback, **local_request)
                    elapsed = time.perf_counter() - start_time
                    raw_text = fb_resp["message"]["content"]
                    thought, content = parse_thinking_and_content(raw_text)
                    return LLMResponse(raw=raw_text, thought=thought, content=content, elapsed_seconds=elapsed)
                except Exception as fb_exc:
                    logger.error(f"Fallback sang '{fallback}' thất bại: {fb_exc}")

        elapsed = time.perf_counter() - start_time
        err_msg = f"Lỗi kết nối Ollama model '{chosen_model}': {str(exc)}"
        return LLMResponse(raw=err_msg, thought="", content=err_msg, elapsed_seconds=elapsed)


def chat_with_llm_safe(
    message: str,
    system_prompt: Optional[str] = None,
    history: Optional[List[Dict[str, str]]] = None,
    model: Optional[str] = None,
    temperature: float = 0.6,
    timeout_secs: Optional[float] = None,
    max_retries: int = 2,
) -> LLMResponse:
    """
    Robust LLM caller:
    - Enforces timeout via ThreadPoolExecutor.
    - Retries on transient failure or timeout up to max_retries.
    - Logs running duration per attempt.
    - Returns structured LLMResponse with graceful fallback on complete failure.
    """
    timeout = timeout_secs or settings.ollama_timeout
    chosen_model = model or settings.ollama_model

    last_error = ""
    for attempt in range(max_retries + 1):
        t0 = time.perf_counter()
        logger.info(f"Gửi yêu cầu tới LLM '{chosen_model}' (lần thử {attempt + 1}/{max_retries + 1}, timeout={timeout}s)...")

        with ThreadPoolExecutor(max_workers=1) as executor:
            future = executor.submit(
                chat_with_llm,
                message=message,
                system_prompt=system_prompt,
                history=history,
                model=chosen_model,
                temperature=temperature,
            )
            try:
                result = future.result(timeout=timeout)
                elapsed = time.perf_counter() - t0
                result.elapsed_seconds = elapsed

                # If the returned content is an error message from chat_with_llm
                if result.content.startswith("Lỗi kết nối Ollama"):
                    last_error = result.content
                    logger.warning(f"Lỗi phản hồi từ LLM (lần thử {attempt + 1}): {last_error}")
                    if attempt < max_retries:
                        time.sleep(0.5 * (attempt + 1))
                        continue
                    return result

                logger.info(f"LLM hoàn thành trong {elapsed:.2f}s (lần thử {attempt + 1}).")
                return result

            except FuturesTimeoutError:
                elapsed = time.perf_counter() - t0
                last_error = f"LLM quá thời gian chờ sau {timeout:.1f}s (bận hoặc xử lý quá lâu)."
                logger.warning(f"LLM timeout sau {elapsed:.2f}s (lần thử {attempt + 1}).")
                if attempt < max_retries:
                    time.sleep(0.5 * (attempt + 1))
                    continue

            except Exception as exc:
                elapsed = time.perf_counter() - t0
                last_error = f"Lỗi ngoại lệ khi gọi LLM: {str(exc)}"
                logger.warning(f"Lỗi LLM sau {elapsed:.2f}s (lần thử {attempt + 1}): {exc}")
                if attempt < max_retries:
                    time.sleep(0.5 * (attempt + 1))
                    continue

    fallback_msg = f"[Lỗi hệ thống: {last_error}]"
    return LLMResponse(
        raw=fallback_msg,
        thought="",
        content=fallback_msg,
        elapsed_seconds=timeout,
    )


def check_ollama_status() -> Dict[str, Any]:
    """
    Verifies LLM status (Groq Cloud / Gemini API / Local Ollama).
    """
    provider = settings.llm_provider.lower().strip()
    if provider == "groq" or (provider == "auto" and bool(settings.groq_api_key.strip())):
        groq_models = [settings.groq_model] + [m.strip() for m in settings.groq_fallback_models.split(",") if m.strip()]
        return {
            "connected": True,
            "target_model": f"Groq: {settings.groq_model}",
            "target_model_installed": True,
            "available_models": groq_models,
            "provider": "groq",
        }

    if provider == "gemini" or (provider == "auto" and bool(settings.gemini_api_key.strip())):
        return {
            "connected": True,
            "target_model": f"Gemini: {settings.gemini_model}",
            "target_model_installed": True,
            "available_models": [settings.gemini_model],
            "provider": "gemini",
        }

    try:
        with httpx.Client(timeout=3.0) as http_client:
            res = http_client.get(f"{settings.ollama_base_url}/api/tags")
            if res.status_code == 200:
                data = res.json()
                models = [m.get("name") for m in data.get("models", [])]
                is_target_installed = any(
                    settings.ollama_model in m or m.startswith(settings.ollama_model.split(":")[0])
                    for m in models
                )
                return {
                    "connected": True,
                    "target_model": settings.ollama_model,
                    "target_model_installed": is_target_installed,
                    "available_models": models,
                    "provider": "ollama",
                }
            return {
                "connected": False,
                "error": f"Ollama HTTP {res.status_code}",
                "available_models": [],
                "provider": "ollama",
            }
    except Exception as exc:
        return {
            "connected": False,
            "error": str(exc),
            "available_models": [],
            "provider": "ollama",
        }
