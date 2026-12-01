"""
Classification Worker
----------------------
Xử lý classification_jobs từ DB queue.
Chạy như một APScheduler job song song với email_poller.
"""
from __future__ import annotations

import logging
from datetime import datetime, timedelta
from typing import Optional

from app.database.database import SessionLocal
from app.database.models import (
    ClassificationJobRecord,
    ClassificationLogRecord,
    ClassificationFeedbackRecord,
    EmailFolderRuleRecord,
    EmailProcessedRecord,
)
from app.agents.classification.orchestrator import classification_orchestrator, ClassificationResult
from app.integrations.gmail import gmail_service

logger = logging.getLogger(__name__)

MAX_RETRIES = 3
RETRY_BACKOFF_SECONDS = [30, 120, 300]  # 30s, 2m, 5m


class ClassificationWorker:
    """
    Background worker xử lý các email chờ phân loại.
    Mỗi lần `process_pending_jobs()` được gọi (bởi APScheduler),
    worker lấy tối đa `batch_size` job ở trạng thái PENDING, xử lý và cập nhật kết quả.
    """

    def __init__(self, batch_size: int = 10):
        self.batch_size = batch_size

    # ------------------------------------------------------------------ public

    def enqueue(self, email_id: str, db=None) -> bool:
        """
        Thêm email vào hàng đợi phân loại (idempotent).
        Trả về True nếu job mới được tạo, False nếu đã tồn tại.
        """
        close_db = db is None
        if close_db:
            db = SessionLocal()
        try:
            existing = db.query(ClassificationJobRecord).filter_by(email_id=email_id).first()
            if existing:
                return False
            job = ClassificationJobRecord(email_id=email_id, status="PENDING")
            db.add(job)
            db.commit()
            return True
        except Exception as exc:
            logger.warning(f"[ClassificationWorker] enqueue error: {exc}")
            db.rollback()
            return False
        finally:
            if close_db:
                db.close()

    def trigger_immediate_processing(self):
        """Khởi chạy xử lý hàng đợi ngay lập tức trong background thread nếu có job."""
        import threading
        t = threading.Thread(target=self.process_pending_jobs, daemon=True)
        t.start()

    def process_pending_jobs(self, max_total: int = 50):
        """Main loop – gọi bởi APScheduler hoặc trigger ngầm."""
        db = SessionLocal()
        try:
            total_processed = 0
            while total_processed < max_total:
                now = datetime.utcnow()
                jobs = (
                    db.query(ClassificationJobRecord)
                    .filter(
                        ClassificationJobRecord.status == "PENDING",
                        (
                            ClassificationJobRecord.next_retry_at.is_(None)
                            | (ClassificationJobRecord.next_retry_at <= now)
                        ),
                    )
                    .order_by(ClassificationJobRecord.created_at)
                    .limit(self.batch_size)
                    .all()
                )

                if not jobs:
                    break

                logger.info(f"[ClassificationWorker] Xử lý {len(jobs)} job(s) pending...")

                for job in jobs:
                    self._process_one(job, db)
                    total_processed += 1

        except Exception as exc:
            logger.error(f"[ClassificationWorker] process_pending_jobs error: {exc}", exc_info=True)
        finally:
            db.close()

    # ------------------------------------------------------------------ private

    def _process_one(self, job: ClassificationJobRecord, db):
        """Xử lý một job phân loại."""
        claimed = db.query(ClassificationJobRecord).filter_by(id=job.id, status="PENDING").filter(
            (ClassificationJobRecord.next_retry_at.is_(None))
            | (ClassificationJobRecord.next_retry_at <= datetime.utcnow())
        ).update({"status": "PROCESSING"}, synchronize_session=False)
        if not claimed:
            db.rollback()
            return
        db.commit()

        email: Optional[EmailProcessedRecord] = (
            db.query(EmailProcessedRecord).filter_by(id=job.email_id).first()
        )
        if not email:
            job.status = "FAILED"
            job.last_error = "Email không tồn tại trong DB."
            job.completed_at = datetime.utcnow()
            db.commit()
            return

        # Email đã phân loại thủ công → bỏ qua
        if email.is_manually_classified:
            if email.classification_status == "PENDING":
                email.classification_status = "MANUAL"
                email.classification_method = "MANUAL"
            job.status = "DONE"
            job.completed_at = datetime.utcnow()
            db.commit()
            return

        # Lấy tất cả folder rules của hệ thống (single-user MVP)
        folder_records = db.query(EmailFolderRuleRecord).all()

        # Chuyển SQLAlchemy record sang dict
        email_data = {
            "id": email.id,
            "sender_email": email.sender_email or "",
            "subject": email.subject or "",
            "body": email.body or "",
            "is_manually_classified": email.is_manually_classified,
            "folder": email.folder or "INBOX",
        }

        try:
            result: ClassificationResult = classification_orchestrator.classify(
                email_data=email_data,
                folder_records=folder_records,
                feedback_examples=self._get_feedback_examples(db),
            )

            db.refresh(email)
            if email.is_manually_classified:
                job.status = "DONE"
                job.completed_at = datetime.utcnow()
                db.commit()
                return

            sndr = email.sender or (
                f"{email.sender_name} <{email.sender_email}>"
                if email.sender_name and email.sender_email
                else (email.sender_name or email.sender_email)
            )

            if result.status == "FAILED":
                self._save_log(
                    email.id,
                    email.folder,
                    result,
                    db,
                    email_subject=email.subject,
                    sender=sndr,
                    sender_email=email.sender_email,
                )
                self._handle_retry(job, result.error or result.reason, db)
                return

            previous_folder = email.folder
            self._apply_result(email, result)
            self._save_log(
                email.id,
                previous_folder,
                result,
                db,
                email_subject=email.subject,
                sender=sndr,
                sender_email=email.sender_email,
            )

            job.status = "DONE"
            job.completed_at = datetime.utcnow()
            db.commit()
            self._sync_gmail_label(email.id, result, folder_records)
            logger.info(
                f"[ClassificationWorker] email={email.id} → "
                f"status={result.status} folder={result.folder_name} "
                f"method={result.method} confidence={result.confidence}"
            )

        except Exception as exc:
            logger.error(f"[ClassificationWorker] error processing email={job.email_id}: {exc}", exc_info=True)
            db.rollback()
            self._handle_retry(job, str(exc), db)

    def _apply_result(self, email: EmailProcessedRecord, result: ClassificationResult):
        """Áp dụng kết quả phân loại vào email record."""
        email.classification_status = result.status
        email.classification_method = result.method
        email.confidence_score = result.confidence
        email.classified_at = datetime.utcnow()
        email.suggested_folder = result.folder_name if result.status == "SUGGESTED" else None

        if result.status == "CLASSIFIED" and result.auto_classify and result.folder_name:
            email.folder = result.folder_name

    def _sync_gmail_label(self, email_id: str, result: ClassificationResult, folder_records: list):
        if not email_id.startswith("gmail-") or result.status != "CLASSIFIED" or not result.folder_name:
            return
        try:
            folder = next((folder for folder in folder_records if folder.id == result.folder_id), None)
            if folder and folder.auto_apply_gmail_label and gmail_service.is_authenticated():
                gmail_service.add_label_to_message(email_id, result.folder_name)
        except Exception as exc:
            logger.debug(f"Gmail sync error: {exc}")

    def _save_log(
        self,
        email_id: str,
        previous_folder: str,
        result: ClassificationResult,
        db,
        email_subject: Optional[str] = None,
        sender: Optional[str] = None,
        sender_email: Optional[str] = None,
    ):
        """Lưu ClassificationLogRecord."""
        log = ClassificationLogRecord(
            email_id=email_id,
            email_subject=email_subject,
            sender=sender,
            sender_email=sender_email,
            previous_folder=previous_folder,
            target_folder=result.folder_name,
            classification_method=result.method,
            confidence_score=result.confidence,
            reason=result.reason,
            detected_intent=result.detected_intent,
            status=result.status,
            processing_time_ms=result.processing_time_ms,
        )
        log.set_matched_rule_ids(result.matched_rule_ids)
        db.add(log)

    def _get_feedback_examples(self, db) -> list:
        """Lấy các feedback đúng gần nhất để inject vào AI prompt."""
        feedbacks = (
            db.query(EmailProcessedRecord.subject, ClassificationFeedbackRecord.corrected_folder)
            .join(EmailProcessedRecord, EmailProcessedRecord.id == ClassificationFeedbackRecord.email_id)
            .filter(
                ClassificationFeedbackRecord.feedback_type == "WRONG_FOLDER",
                ClassificationFeedbackRecord.corrected_folder != "",
            )
            .order_by(ClassificationFeedbackRecord.created_at.desc())
            .limit(5)
            .all()
        )
        return [
            {"subject": subject or "", "corrected_folder": corrected_folder}
            for subject, corrected_folder in feedbacks
        ]

    def _handle_retry(self, job: ClassificationJobRecord, error: str, db):
        """Exponential backoff retry logic."""
        job.retry_count = (job.retry_count or 0) + 1
        job.last_error = error[:500]

        if job.retry_count >= MAX_RETRIES:
            job.status = "FAILED"
            job.completed_at = datetime.utcnow()
            job.next_retry_at = None
            db.query(EmailProcessedRecord).filter(
                EmailProcessedRecord.id == job.email_id,
                EmailProcessedRecord.classification_status == "PENDING",
                EmailProcessedRecord.is_manually_classified.is_not(True),
            ).update({
                "classification_status": "FAILED",
                "classification_method": None,
                "confidence_score": None,
                "suggested_folder": None,
            }, synchronize_session=False)
            logger.warning(f"[ClassificationWorker] Job {job.id} đã thất bại sau {MAX_RETRIES} lần thử.")
        else:
            backoff = RETRY_BACKOFF_SECONDS[min(job.retry_count - 1, len(RETRY_BACKOFF_SECONDS) - 1)]
            job.next_retry_at = datetime.utcnow() + timedelta(seconds=backoff)
            job.status = "PENDING"
            logger.info(f"[ClassificationWorker] Job {job.id} retry #{job.retry_count} sau {backoff}s.")

        db.commit()


classification_worker = ClassificationWorker()
