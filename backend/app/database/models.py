from datetime import datetime
import json
import uuid
from sqlalchemy import Boolean, Column, DateTime, Float, Integer, String, Text
from app.database.database import Base


class DocumentRecord(Base):
    __tablename__ = "documents"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    filename = Column(String(255), nullable=False)
    total_pages = Column(Integer, default=1)
    executive_summary = Column(Text, nullable=True)
    full_markdown = Column(Text, nullable=True)
    deadlines_json = Column(Text, default="[]")
    created_at = Column(DateTime, default=datetime.utcnow)

    def set_deadlines(self, items: list):
        self.deadlines_json = json.dumps(items, ensure_ascii=False)

    def get_deadlines(self) -> list:
        try:
            return json.loads(self.deadlines_json)
        except Exception:
            return []


class CalendarRecord(Base):
    __tablename__ = "calendar_events"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    title = Column(String(255), nullable=False)
    start_time = Column(DateTime, nullable=False)
    end_time = Column(DateTime, nullable=False)
    reminder_minutes = Column(Integer, default=30)
    location = Column(String(255), default="")
    description = Column(Text, default="")
    source_type = Column(String(50), default="prompt")
    source_reference = Column(String(255), nullable=True)
    ics_path = Column(String(500), nullable=True)
    synced_desktop = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)


class SolutionRecord(Base):
    __tablename__ = "solutions"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    problem = Column(Text, nullable=False)
    root_cause = Column(Text, nullable=True)
    full_markdown = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class EmailProcessedRecord(Base):
    __tablename__ = "emails_processed"

    id = Column(String(128), primary_key=True)  # Provider message id (e.g. gmail-xxx, graph-xxx, desktop-xxx)
    source = Column(String(50), nullable=False)  # "gmail", "graph", "desktop", "imap", "eml"
    subject = Column(String(500), default="(Không có tiêu đề)")
    sender_email = Column(String(255), default="")
    sender_name = Column(String(255), default="")
    sender = Column(String(255), default="")
    received_time = Column(String(100), default="")
    folder = Column(String(100), default="INBOX")
    urgency = Column(String(20), default="Trung bình")  # "Thấp", "Trung bình", "Cao", "Khẩn cấp"
    category = Column(String(50), default="Khác")  # "Nộp bài", "Học vụ", "Thắc mắc", "Công việc", "Khẩn cấp", "Khác"
    body = Column(Text, nullable=True)
    body_snippet = Column(Text, nullable=True)
    summary = Column(Text, nullable=True)  # Toàn bộ nội dung phân tích Markdown
    full_analysis = Column(Text, nullable=True)
    issue_description = Column(Text, nullable=True)
    calendar_hint = Column(Text, nullable=True)
    has_issue_to_solve = Column(Boolean, default=False)
    has_calendar_event = Column(Boolean, default=False)
    has_attachments = Column(Boolean, default=False)
    pdf_attachments_count = Column(Integer, default=0)
    pdf_filename = Column(String(255), nullable=True)
    pdf_summary = Column(Text, nullable=True)
    calendar_events_count = Column(Integer, default=0)
    solution_generated = Column(Boolean, default=False)
    status = Column(String(50), default="processed")  # "processed", "skipped", "error"
    error_message = Column(Text, nullable=True)
    processed_at = Column(DateTime, default=datetime.utcnow)
    # === Hybrid Classification Status ===
    classification_status = Column(String(20), default="PENDING")
    # PENDING | PROCESSING | CLASSIFIED | SUGGESTED | UNCLASSIFIED | FAILED | MANUAL
    classification_method = Column(String(20), nullable=True)
    # RULE_BASED | AI_BASED | MANUAL
    is_manually_classified = Column(Boolean, default=False)
    confidence_score = Column(Float, nullable=True)
    suggested_folder = Column(String(100), nullable=True)
    classified_at = Column(DateTime, nullable=True)


class EmailFolderRuleRecord(Base):
    __tablename__ = "email_folder_rules"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    folder_name = Column(String(100), nullable=False, unique=True)
    description = Column(Text, default="")
    keywords_json = Column(Text, default="[]")  # e.g. ["bài tập", "nộp bài", "assignment"]
    senders_json = Column(Text, default="[]")   # e.g. ["*@student.edu.vn", "daotao@..."]
    color = Column(String(20), default="#3B82F6")
    auto_apply_gmail_label = Column(Boolean, default=True)
    # === Hybrid Classification Fields ===
    priority = Column(Integer, default=0)          # Bigger = higher priority
    rule_operator = Column(String(5), default="OR")  # "AND" | "OR"
    rule_enabled = Column(Boolean, default=True)   # Enable rule-based agent for this folder
    ai_enabled = Column(Boolean, default=True)     # Enable AI agent for this folder
    auto_classify = Column(Boolean, default=True)  # Auto-move (vs suggest only)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def get_keywords(self) -> list:
        try:
            return json.loads(self.keywords_json)
        except Exception:
            return []

    def set_keywords(self, items: list):
        self.keywords_json = json.dumps(items, ensure_ascii=False)

    def get_senders(self) -> list:
        try:
            return json.loads(self.senders_json)
        except Exception:
            return []

    def set_senders(self, items: list):
        self.senders_json = json.dumps(items, ensure_ascii=False)


class RLFeedbackRecord(Base):
    __tablename__ = "rl_feedbacks"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    agent_type = Column(String(50), nullable=False)  # "summary", "solution", "calendar", "router"
    prompt = Column(Text, nullable=False)  # User input / problem prompt
    response = Column(Text, nullable=False)  # Model raw response (candidate / rejected)
    corrected_response = Column(Text, nullable=True)  # User's corrected response (chosen target)
    rating = Column(Integer, default=0)  # 1 to 5, or thumbs up (+1) / thumbs down (-1)
    feedback_notes = Column(Text, nullable=True)  # Specific suggestions or critique
    metadata_json = Column(Text, default="{}")
    created_at = Column(DateTime, default=datetime.utcnow)


class TaskRecord(Base):
    __tablename__ = "tasks"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    title = Column(String(500), nullable=False)
    due_date = Column(DateTime, nullable=True)
    priority = Column(String(20), default="medium")  # "low", "medium", "high"
    status = Column(String(20), default="pending")  # "pending", "completed"
    source_type = Column(String(50), default="prompt")  # "email", "pdf", "prompt"
    source_reference = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class ChatSessionRecord(Base):
    __tablename__ = "chat_sessions"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    title = Column(String(255), default="Cuộc trò chuyện mới")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class ChatMessageRecord(Base):
    __tablename__ = "chat_messages"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    session_id = Column(String(36), index=True, nullable=False)
    role = Column(String(20), nullable=False)  # "user", "ai"
    content = Column(Text, nullable=False)
    thinking_process = Column(Text, default="")
    agents_invoked_json = Column(Text, default="[]")
    metadata_json = Column(Text, default="{}")
    created_at = Column(DateTime, default=datetime.utcnow)


# ============================================================
# Hybrid Email Classification Agent – New Tables
# ============================================================

class ClassificationLogRecord(Base):
    """Lịch sử phân loại email (Classification History)."""
    __tablename__ = "classification_logs"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    email_id = Column(String(128), nullable=False, index=True)
    email_subject = Column(String(500), nullable=True)         # Tiêu đề email
    sender = Column(String(255), nullable=True)                # Tên / Tên hiển thị người gửi
    sender_email = Column(String(255), nullable=True)          # Địa chỉ email người gửi
    previous_folder = Column(String(100), nullable=True)
    target_folder = Column(String(100), nullable=True)
    classification_method = Column(String(20), nullable=True)  # RULE_BASED | AI_BASED | MANUAL
    matched_rule_ids_json = Column(Text, default="[]")        # JSON list of matched rule IDs
    confidence_score = Column(Float, nullable=True)
    reason = Column(Text, nullable=True)
    detected_intent = Column(String(255), nullable=True)
    model_version = Column(String(100), nullable=True)
    status = Column(String(20), nullable=False)                # CLASSIFIED | SUGGESTED | UNCLASSIFIED | FAILED
    processing_time_ms = Column(Integer, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    def get_matched_rule_ids(self) -> list:
        try:
            return json.loads(self.matched_rule_ids_json)
        except Exception:
            return []

    def set_matched_rule_ids(self, items: list):
        self.matched_rule_ids_json = json.dumps(items, ensure_ascii=False)


class ClassificationJobRecord(Base):
    """DB-backed job queue thay thế Message Queue bên ngoài (phù hợp MVP SQLite)."""
    __tablename__ = "classification_jobs"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    email_id = Column(String(128), nullable=False, unique=True, index=True)
    status = Column(String(20), default="PENDING")  # PENDING | PROCESSING | DONE | FAILED
    retry_count = Column(Integer, default=0)
    last_error = Column(Text, nullable=True)
    next_retry_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)


class ClassificationFeedbackRecord(Base):
    """Phản hồi người dùng khi phân loại sai."""
    __tablename__ = "classification_feedback"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    email_id = Column(String(128), nullable=False, index=True)
    classification_log_id = Column(String(36), nullable=True)
    predicted_folder = Column(String(100), nullable=True)
    corrected_folder = Column(String(100), nullable=True)
    feedback_type = Column(String(20), default="WRONG_FOLDER")  # WRONG_FOLDER | CORRECT
    created_at = Column(DateTime, default=datetime.utcnow)

