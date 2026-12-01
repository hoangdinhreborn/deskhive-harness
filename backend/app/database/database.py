from pathlib import Path
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

from app.config import settings

# Ensure data directory exists
db_dir = Path("data")
db_dir.mkdir(parents=True, exist_ok=True)

# Connect args for sqlite
connect_args = {"check_same_thread": False} if "sqlite" in settings.database_url else {}

engine = create_engine(
    settings.database_url,
    connect_args=connect_args,
    echo=False,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    import app.database.models  # noqa: F401
    Base.metadata.create_all(bind=engine)
    # Lightweight schema migration for SQLite
    try:
        with engine.connect() as conn:
            # --- emails_processed migrations ---
            cursor = conn.exec_driver_sql("PRAGMA table_info(emails_processed);")
            existing_cols = [row[1] for row in cursor.fetchall()]
            new_cols = {
                "folder": "VARCHAR(100) DEFAULT 'INBOX'",
                "urgency": "VARCHAR(20) DEFAULT 'Trung bình'",
                "category": "VARCHAR(50) DEFAULT 'Khác'",
                "sender_name": "VARCHAR(255) DEFAULT ''",
                "sender": "VARCHAR(255) DEFAULT ''",
                "body": "TEXT",
                "body_snippet": "TEXT",
                "summary": "TEXT",
                "full_analysis": "TEXT",
                "issue_description": "TEXT",
                "calendar_hint": "TEXT",
                "has_issue_to_solve": "BOOLEAN DEFAULT 0",
                "has_calendar_event": "BOOLEAN DEFAULT 0",
                "pdf_filename": "VARCHAR(255)",
                "pdf_summary": "TEXT",
                # Hybrid classification status columns
                "classification_status": "VARCHAR(20) DEFAULT 'PENDING'",
                "classification_method": "VARCHAR(20)",
                "is_manually_classified": "BOOLEAN DEFAULT 0",
                "confidence_score": "REAL",
                "suggested_folder": "VARCHAR(100)",
                "classified_at": "DATETIME",
            }
            for col_name, col_type in new_cols.items():
                if existing_cols and col_name not in existing_cols:
                    conn.exec_driver_sql(f"ALTER TABLE emails_processed ADD COLUMN {col_name} {col_type};")

            # --- email_folder_rules migrations ---
            cursor2 = conn.exec_driver_sql("PRAGMA table_info(email_folder_rules);")
            existing_rule_cols = [row[1] for row in cursor2.fetchall()]
            new_rule_cols = {
                "priority": "INTEGER DEFAULT 0",
                "rule_operator": "VARCHAR(5) DEFAULT 'OR'",
                "rule_enabled": "BOOLEAN DEFAULT 1",
                "ai_enabled": "BOOLEAN DEFAULT 1",
                "auto_classify": "BOOLEAN DEFAULT 1",
                "updated_at": "DATETIME",
                "description": "TEXT DEFAULT ''",
            }
            for col_name, col_type in new_rule_cols.items():
                if existing_rule_cols and col_name not in existing_rule_cols:
                    conn.exec_driver_sql(f"ALTER TABLE email_folder_rules ADD COLUMN {col_name} {col_type};")

            # --- classification_logs migrations ---
            cursor3 = conn.exec_driver_sql("PRAGMA table_info(classification_logs);")
            existing_log_cols = [row[1] for row in cursor3.fetchall()]
            new_log_cols = {
                "email_subject": "VARCHAR(500)",
                "sender": "VARCHAR(255)",
                "sender_email": "VARCHAR(255)",
            }
            for col_name, col_type in new_log_cols.items():
                if existing_log_cols and col_name not in existing_log_cols:
                    conn.exec_driver_sql(f"ALTER TABLE classification_logs ADD COLUMN {col_name} {col_type};")

            # Reconcile older emails left pending after their classification job failed.
            conn.exec_driver_sql("""
                UPDATE emails_processed
                SET classification_status = 'FAILED', classification_method = NULL,
                    confidence_score = NULL, suggested_folder = NULL
                WHERE classification_status = 'PENDING'
                  AND is_manually_classified IS NOT TRUE
                  AND EXISTS (
                      SELECT 1 FROM classification_jobs
                      WHERE email_id = emails_processed.id AND status = 'FAILED'
                  )
            """)

            conn.commit()
    except Exception:
        pass


init_db()
