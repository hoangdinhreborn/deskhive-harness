import os
from pathlib import Path
from typing import List, Union
from dotenv import load_dotenv
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# Single Source of Truth: Locate the root .env file
# Local: backend/app/config.py -> 3 levels up is project root
# Docker: /app/app/config.py -> 2 levels up is /app
_CANDIDATE_ROOT = Path(__file__).resolve().parent.parent.parent
if (_CANDIDATE_ROOT / "data").exists() or (_CANDIDATE_ROOT / ".env").exists():
    ROOT_DIR = _CANDIDATE_ROOT
else:
    ROOT_DIR = Path(__file__).resolve().parent.parent
ROOT_ENV_FILE = ROOT_DIR / ".env"

if ROOT_ENV_FILE.is_file():
    load_dotenv(dotenv_path=str(ROOT_ENV_FILE), override=True)


class Settings(BaseSettings):
    app_name: str = "Local Multi-Agent AI Assistant"
    app_env: str = "development"

    # LLM Settings (Local Ollama / Groq Cloud / Gemini API / OpenRouter)
    llm_provider: str = "auto"  # "auto", "ollama", "groq", "gemini"
    
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "deepseek-r1:8b"
    ollama_timeout: float = 180.0

    # Groq Cloud API (Free Tier: 1000 req/day/model)
    groq_api_key: str = ""
    groq_model: str = "openai/gpt-oss-120b"
    groq_fallback_models: str = "openai/gpt-oss-20b,qwen/qwen3.8-27b,llama-3.3-70b-versatile,llama-3.1-8b-instant"
    groq_base_url: str = "https://api.groq.com/openai/v1"

    # Google Gemini API
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"
    gemini_base_url: str = "https://generativelanguage.googleapis.com/v1beta/openai"

    # OpenRouter API (Dự phòng cấp 2)
    openrouter_api_key: str = ""
    openrouter_model: str = "google/gemini-2.0-flash-exp:free"
    openrouter_base_url: str = "https://openrouter.ai/api/v1"

    # Email & Sender Filtering (Gmail API & EML)
    allowed_senders: Union[str, List[str]] = []

    # Calendar Integration (Google Calendar API & RFC-5545 .ics)
    calendar_provider: str = "google"  # "google", "local"
    calendar_default_reminder_minutes: int = 30
    calendar_timezone: str = "Asia/Ho_Chi_Minh"

    # Google Cloud Integration (Calendar & Gmail)
    google_credentials_path: str = "data/tokens/google_credentials.json"
    google_calendar_token_path: str = "data/tokens/google_calendar_token.json"
    google_gmail_token_path: str = "data/tokens/google_gmail_token.json"
    gmail_label: str = "INBOX"
    google_oauth_port: int = 0

    # Optional: Google OAuth Credentials & Refresh Tokens directly via .env (zero-file setup)
    google_client_id: str = ""
    google_client_secret: str = ""
    google_project_id: str = ""
    google_gmail_refresh_token: str = ""
    google_calendar_refresh_token: str = ""
    google_credentials_json: str = ""
    google_gmail_token_json: str = ""
    google_calendar_token_json: str = ""

    # Email Polling Daemon
    email_poll_interval_minutes: int = 5

    # PDF Processing Settings
    pdf_max_size_mb: int = 50
    pdf_max_pages: int = 1000
    pdf_ocr_enabled: bool = False

    # Database
    database_url: str = "sqlite:///./data/assistant.db"

    @field_validator("allowed_senders", mode="before")
    @classmethod
    def parse_allowed_senders(cls, v: Union[str, List[str]]) -> List[str]:
        if isinstance(v, str):
            if not v.strip():
                return []
            return [s.strip().lower() for s in v.split(",") if s.strip()]
        if isinstance(v, list):
            return [str(s).strip().lower() for s in v if str(s).strip()]
        return []

    def get_effective_allowed_senders(self) -> List[str]:
        """Returns the sorted list of allowed senders."""
        senders = list(self.allowed_senders) if isinstance(self.allowed_senders, list) else []
        return sorted(list(set(senders)))

    # Configure Pydantic to read exclusively from the root .env
    model_config = SettingsConfigDict(
        env_file=str(ROOT_ENV_FILE) if ROOT_ENV_FILE.is_file() else ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()


def resolve_path(p: Union[str, Path]) -> Path:
    """Resolve relative paths against the project root so behaviour does not depend on CWD."""
    path = Path(p)
    return path if path.is_absolute() else ROOT_DIR / path
