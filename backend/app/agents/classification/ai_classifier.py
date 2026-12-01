"""
AI Classification Agent
------------------------
Dùng LLM để phân loại email dựa trên ngữ nghĩa, ngữ cảnh, mục đích.
Chỉ được gọi khi Rule-based Agent không xác định được folder duy nhất.
AI chỉ ĐỀ XUẤT quyết định – backend (Orchestrator) quyết định hành động cuối cùng.
"""
from __future__ import annotations

import logging
import time
from dataclasses import dataclass
from typing import List, Optional

from app.llm.ollama import chat_with_llm, extract_json_from_response
from .prompts import CLASSIFICATION_SYSTEM_PROMPT

logger = logging.getLogger(__name__)

MAX_BODY_CHARS = 1500   # Giới hạn token – tránh gửi nội dung nhạy cảm quá nhiều
MAX_FOLDERS = 10        # Giới hạn số folder gửi vào prompt một lần


@dataclass
class AIClassificationResult:
    folder_id: Optional[str]
    folder_name: Optional[str]
    confidence: float
    reason: str
    detected_intent: str
    method: str = "AI_BASED"
    model_version: str = ""
    processing_time_ms: int = 0
    error: Optional[str] = None


class AIClassifier:
    """
    AI Agent phân loại email bằng LLM với structured JSON output.
    - Input: email dict + danh sách folder records (đã lọc ai_enabled=True)
    - Output: AIClassificationResult
    """

    def classify(
        self,
        email_data: dict,
        folder_records: list,
        feedback_examples: Optional[List[dict]] = None,
    ) -> AIClassificationResult:
        t0 = time.perf_counter()

        if not folder_records:
            return AIClassificationResult(
                folder_id=None,
                folder_name=None,
                confidence=0.0,
                reason="Không có folder nào bật AI phân loại.",
                detected_intent="",
                error="no_folders",
            )

        # Giới hạn số folder để tránh prompt quá dài
        active_folders = folder_records[:MAX_FOLDERS]

        # Build folder context
        folder_options = [
            '- folder_id: null, name: "INBOX", description: "Mục đích chính nằm ngoài mô tả các folder bên dưới. '
            'Chọn khi chỉ trùng tên tổ chức hoặc chủ đề, hoặc có trường hợp loại trừ."',
        ]
        folder_options.extend(
            f"- folder_id: \"{f.id}\", name: \"{f.folder_name}\", description: \"{getattr(f, 'description', '') or ''}\""
            for f in active_folders
        )
        folders_context = "\n".join(folder_options)

        # Build feedback context (nếu có)
        feedback_context = ""
        if feedback_examples:
            folder_names = {f.folder_name for f in active_folders}
            examples = [ex for ex in feedback_examples if ex.get("corrected_folder") in folder_names][:5]
            fb_lines = []
            for ex in examples:
                fb_lines.append(
                    f"  - Subject: \"{ex.get('subject', '')}\", "
                    f"Folder đúng: \"{ex.get('corrected_folder', '')}\""
                )
            if fb_lines:
                feedback_context = "\nVÍ DỤ PHÂN LOẠI TRƯỚC (người dùng đã xác nhận):\n" + "\n".join(fb_lines) + "\n"

        # Truncate body
        body_raw = (email_data.get("body") or email_data.get("body_text") or "").strip()
        body_truncated = body_raw[:MAX_BODY_CHARS]
        if len(body_raw) > MAX_BODY_CHARS:
            body_truncated += "\n[...nội dung bị cắt bớt...]"

        user_message = (
            f"EMAIL CẦN PHÂN LOẠI:\n"
            f"From: {email_data.get('sender_email', '')}\n"
            f"Subject: {email_data.get('subject', '(Không có tiêu đề)')}\n"
            f"Body:\n{body_truncated}\n\n"
            f"DANH SÁCH FOLDER CHO PHÉP:\n{folders_context}\n"
            f"{feedback_context}\n"
            f"Hãy phân loại email này và trả về JSON theo schema đã quy định."
        )

        try:
            response = chat_with_llm(
                message=user_message,
                system_prompt=CLASSIFICATION_SYSTEM_PROMPT,
                temperature=0.1,  # Low temperature → deterministic output
                ollama_json_mode=True,
            )

            elapsed_ms = int((time.perf_counter() - t0) * 1000)
            raw_content = response.content

            # Parse JSON output
            parsed = extract_json_from_response(raw_content)

            if not isinstance(parsed, dict):
                logger.warning(f"AI classification: JSON parse failed. Raw: {raw_content[:200]}")
                return self._fallback_result(elapsed_ms, "json_parse_error")

            folder_id = parsed.get("folder_id")
            confidence = float(parsed.get("confidence", 0.0))
            reason = str(parsed.get("reason", ""))[:200]
            detected_intent = str(parsed.get("detected_intent", ""))[:200]

            # Security: validate folder_id thuộc danh sách được phép
            allowed_ids = {str(f.id) for f in active_folders}
            folder_name = None

            if folder_id and folder_id not in allowed_ids:
                logger.warning(
                    f"AI trả về folder_id không hợp lệ: '{folder_id}'. "
                    f"Allowed: {allowed_ids}. Reject."
                )
                folder_id = None
                confidence = 0.0
                reason = "AI trả về folder không hợp lệ – bị từ chối."
            elif folder_id:
                # Tìm tên folder
                for f in active_folders:
                    if str(f.id) == folder_id:
                        folder_name = f.folder_name
                        break
            else:
                confidence = 0.0

            # Clamp confidence
            confidence = max(0.0, min(1.0, confidence))

            return AIClassificationResult(
                folder_id=folder_id,
                folder_name=folder_name,
                confidence=confidence,
                reason=reason,
                detected_intent=detected_intent,
                method="AI_BASED",
                model_version=getattr(response, "model", ""),
                processing_time_ms=elapsed_ms,
            )

        except Exception as exc:
            elapsed_ms = int((time.perf_counter() - t0) * 1000)
            logger.error(f"AI classifier error: {exc}", exc_info=True)
            return self._fallback_result(elapsed_ms, str(exc))

    @staticmethod
    def _fallback_result(elapsed_ms: int, error: str) -> AIClassificationResult:
        return AIClassificationResult(
            folder_id=None,
            folder_name=None,
            confidence=0.0,
            reason="AI không thể xác định folder.",
            detected_intent="",
            method="AI_BASED",
            processing_time_ms=elapsed_ms,
            error=error,
        )


ai_classifier = AIClassifier()

