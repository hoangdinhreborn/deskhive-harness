"""
Classification API
-------------------
Endpoints cho Hybrid Email Classification Agent.

Routes:
  POST   /api/classifications/classify/{email_id}  – trigger phân loại thủ công
  POST   /api/classifications/preview              – test classification (không lưu)
  POST   /api/classifications/reprocess            – phân loại lại nhiều email
  GET    /api/classifications/logs                 – lịch sử phân loại
  POST   /api/classifications/feedback             – gửi phản hồi khi phân loại sai
  PATCH  /api/classifications/emails/{id}/folder   – chuyển folder thủ công
  GET    /api/classifications/emails/suggested     – email đang chờ user xác nhận
  POST   /api/classifications/emails/{id}/confirm  – xác nhận / từ chối đề xuất
"""
from __future__ import annotations

from datetime import datetime
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError

from app.database.database import get_db
from app.database.models import (
    ClassificationFeedbackRecord,
    ClassificationJobRecord,
    ClassificationLogRecord,
    EmailFolderRuleRecord,
    EmailProcessedRecord,
)
from app.agents.classification.orchestrator import ClassificationResult, classification_orchestrator
from app.services.classification_worker import classification_worker
from app.integrations.gmail import gmail_service

router = APIRouter(prefix="/api/classifications", tags=["Hybrid Email Classification"])


# ------------------------------------------------------------------ Schemas

class ClassifyRequest(BaseModel):
    force_reclassify: bool = Field(False, description="Phân loại lại kể cả khi đã có kết quả")


class PreviewRequest(BaseModel):
    email_id: Optional[str] = Field(None, description="ID email đã có trong DB")
    # Hoặc cung cấp email trực tiếp:
    sender_email: Optional[str] = None
    subject: Optional[str] = None
    body: Optional[str] = None


class ReprocessRequest(BaseModel):
    email_ids: Optional[List[str]] = Field(None, description="Danh sách email_id cần phân loại lại. Để trống = tất cả email")
    reset_manual: bool = Field(False, description="Phân loại lại cả email đã phân loại thủ công")
    reclassify_all: bool = Field(True, description="Xử lý lại cả email đã được phân loại")


class FeedbackRequest(BaseModel):
    email_id: str
    classification_log_id: Optional[str] = None
    predicted_folder: Optional[str] = None
    corrected_folder: str
    feedback_type: str = Field("WRONG_FOLDER", description="WRONG_FOLDER | CORRECT")


class MoveFolderRequest(BaseModel):
    folder_name: str = Field(..., description="Tên folder đích")


class ConfirmSuggestionRequest(BaseModel):
    accept: bool = Field(..., description="True = xác nhận đề xuất, False = từ chối")
    corrected_folder: Optional[str] = Field(None, description="Folder đúng nếu từ chối đề xuất")


# ------------------------------------------------------------------ Endpoints

@router.post("/classify/{email_id}")
def trigger_classify(
    email_id: str,
    req: ClassifyRequest = ClassifyRequest(),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """Trigger phân loại thủ công một email."""
    email = db.query(EmailProcessedRecord).filter_by(id=email_id).first()
    if not email:
        raise HTTPException(status_code=404, detail="Email không tồn tại.")

    if email.is_manually_classified and not req.force_reclassify:
        return {
            "success": False,
            "message": "Email đã được phân loại thủ công. Dùng force_reclassify=true để phân loại lại.",
            "current_folder": email.folder,
        }

    if req.force_reclassify:
        email.is_manually_classified = False
        db.commit()

    # Enqueue và xử lý ngay
    folder_records = db.query(EmailFolderRuleRecord).all()
    email_data = {
        "id": email.id,
        "sender_email": email.sender_email or "",
        "subject": email.subject or "",
        "body": email.body or "",
        "is_manually_classified": email.is_manually_classified,
        "folder": email.folder or "INBOX",
    }

    result = classification_orchestrator.classify(
        email_data, folder_records, classification_worker._get_feedback_examples(db)
    )
    previous_folder = email.folder
    classification_worker._apply_result(email, result)
    sndr = email.sender or (
        f"{email.sender_name} <{email.sender_email}>"
        if email.sender_name and email.sender_email
        else (email.sender_name or email.sender_email)
    )
    classification_worker._save_log(
        email.id,
        previous_folder,
        result,
        db,
        email_subject=email.subject,
        sender=sndr,
        sender_email=email.sender_email,
    )
    db.commit()
    classification_worker._sync_gmail_label(email.id, result, folder_records)

    return {
        "success": True,
        "email_id": email_id,
        "status": result.status,
        "folder": result.folder_name,
        "method": result.method,
        "confidence": result.confidence,
        "reason": result.reason,
    }


@router.post("/preview")
def preview_classification(req: PreviewRequest, db: Session = Depends(get_db)) -> Dict[str, Any]:
    """
    Kiểm tra kết quả phân loại mà KHÔNG lưu vào DB.
    Dùng để test rule/AI trước khi áp dụng thực tế.
    """
    if req.email_id:
        email = db.query(EmailProcessedRecord).filter_by(id=req.email_id).first()
        if not email:
            raise HTTPException(status_code=404, detail="Email không tồn tại.")
        email_data = {
            "id": email.id,
            "sender_email": email.sender_email or "",
            "subject": email.subject or "",
            "body": email.body or "",
            "is_manually_classified": False,  # preview mode: ignore manual flag
        }
    elif req.sender_email or req.subject:
        email_data = {
            "id": "preview",
            "sender_email": req.sender_email or "",
            "subject": req.subject or "",
            "body": req.body or "",
            "is_manually_classified": False,
        }
    else:
        raise HTTPException(status_code=400, detail="Cần cung cấp email_id hoặc sender_email/subject.")

    folder_records = db.query(EmailFolderRuleRecord).all()
    result = classification_orchestrator.classify(
        email_data, folder_records, classification_worker._get_feedback_examples(db)
    )

    return {
        "preview": True,
        "status": result.status,
        "folder": result.folder_name,
        "method": result.method,
        "confidence": result.confidence,
        "reason": result.reason,
        "detected_intent": result.detected_intent,
        "matched_rule_ids": result.matched_rule_ids,
        "processing_time_ms": result.processing_time_ms,
    }


@router.post("/reprocess")
def reprocess_emails(req: ReprocessRequest, db: Session = Depends(get_db)) -> Dict[str, Any]:
    """Phân loại lại nhiều email (đưa vào queue). Xử lý lại cả email đã phân loại khi reclassify_all=True."""
    if req.email_ids:
        emails = db.query(EmailProcessedRecord).filter(
            EmailProcessedRecord.id.in_(req.email_ids)
        ).all()
    else:
        if req.reclassify_all or req.reset_manual:
            query = db.query(EmailProcessedRecord)
        else:
            query = db.query(EmailProcessedRecord).filter(
                or_(
                    EmailProcessedRecord.classification_status.in_(["UNCLASSIFIED", "FAILED", "PENDING"]),
                    EmailProcessedRecord.classification_status == None,
                    EmailProcessedRecord.classification_status == "",
                )
            )
        emails = query.limit(500).all()

    enqueued = 0
    for email in emails:
        if email.is_manually_classified and not req.reset_manual:
            if email.classification_status == "PENDING":
                email.classification_status = "MANUAL"
                email.classification_method = "MANUAL"
                db.commit()
            continue

        jobs = db.query(ClassificationJobRecord).filter_by(email_id=email.id)
        if jobs.first():
            reset = jobs.filter(ClassificationJobRecord.status != "PROCESSING").update(
                {
                    "status": "PENDING",
                    "retry_count": 0,
                    "last_error": None,
                    "next_retry_at": None,
                    "created_at": datetime.utcnow(),
                    "completed_at": None,
                },
                synchronize_session=False,
            )
            if not reset:
                db.rollback()
                continue
        else:
            db.add(ClassificationJobRecord(email_id=email.id, status="PENDING"))

        if req.reset_manual:
            email.is_manually_classified = False
        email.classification_status = "PENDING"
        try:
            db.commit()
        except IntegrityError:
            # Một lần quét khác đã đưa email vào hàng đợi.
            db.rollback()
            continue

        enqueued += 1

    if enqueued > 0:
        classification_worker.trigger_immediate_processing()

    return {
        "success": True,
        "enqueued": enqueued,
        "message": f"Đã đưa {enqueued} email (bao gồm cả email đã phân loại) vào hàng đợi phân loại lại.",
    }


@router.get("/status")
def get_classification_status(db: Session = Depends(get_db)) -> Dict[str, Any]:
    """Trả về trạng thái tiến trình phân loại ngầm và số lượng job trong hàng đợi."""
    pending_count = db.query(ClassificationJobRecord).filter(
        ClassificationJobRecord.status == "PENDING"
    ).count()
    processing_count = db.query(ClassificationJobRecord).filter(
        ClassificationJobRecord.status == "PROCESSING"
    ).count()
    failed_count = db.query(ClassificationJobRecord).filter(
        ClassificationJobRecord.status == "FAILED"
    ).count()
    completed_count = db.query(ClassificationJobRecord).filter(
        ClassificationJobRecord.status == "DONE"
    ).count()
    total_emails = db.query(EmailProcessedRecord).count()
    classified_emails = db.query(EmailProcessedRecord).filter(
        EmailProcessedRecord.classification_status.in_(["CLASSIFIED", "MANUAL", "SUGGESTED"])
    ).count()

    is_busy = (pending_count + processing_count) > 0

    return {
        "is_busy": is_busy,
        "pending_jobs": pending_count,
        "processing_jobs": processing_count,
        "active_queue": pending_count + processing_count,
        "failed_jobs": failed_count,
        "completed_jobs": completed_count,
        "total_emails": total_emails,
        "classified_emails": classified_emails,
    }


@router.post("/process-now")
def process_classification_queue_now() -> Dict[str, Any]:
    """Kích hoạt chạy ngay hàng đợi phân loại trong nền (không cần đợi scheduler 1 phút)."""
    classification_worker.trigger_immediate_processing()
    return {"success": True, "message": "Đã kích hoạt xử lý hàng đợi phân loại email."}


@router.get("/logs")
def get_classification_logs(
    email_id: Optional[str] = None,
    limit: int = 50,
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """Lấy lịch sử phân loại, tự động bổ sung tiêu đề và người gửi nếu có."""
    query = db.query(ClassificationLogRecord).order_by(ClassificationLogRecord.created_at.desc())
    if email_id:
        query = query.filter(ClassificationLogRecord.email_id == email_id)
    logs = query.limit(limit).all()

    # Pre-fetch email records fallback cho các log cũ chưa lưu email_subject/sender
    missing_email_ids = {log.email_id for log in logs if not log.email_subject or not log.sender}
    email_map: Dict[str, Dict[str, Optional[str]]] = {}
    if missing_email_ids:
        emails = db.query(EmailProcessedRecord).filter(EmailProcessedRecord.id.in_(missing_email_ids)).all()
        for e in emails:
            e_sender = e.sender or (
                f"{e.sender_name} <{e.sender_email}>"
                if e.sender_name and e.sender_email
                else (e.sender_name or e.sender_email)
            )
            email_map[e.id] = {
                "subject": e.subject,
                "sender": e_sender,
                "sender_email": e.sender_email,
            }

    items = []
    for log in logs:
        fallback = email_map.get(log.email_id, {})
        subj = log.email_subject or fallback.get("subject")
        sndr = log.sender or fallback.get("sender")
        sndr_email = log.sender_email or fallback.get("sender_email")

        items.append({
            "id": log.id,
            "email_id": log.email_id,
            "email_subject": subj,
            "sender": sndr,
            "sender_email": sndr_email,
            "previous_folder": log.previous_folder,
            "target_folder": log.target_folder,
            "method": log.classification_method,
            "confidence": log.confidence_score,
            "reason": log.reason,
            "detected_intent": log.detected_intent,
            "status": log.status,
            "processing_time_ms": log.processing_time_ms,
            "created_at": log.created_at.isoformat() if log.created_at else None,
        })

    return {
        "total": len(items),
        "items": items,
    }


@router.post("/feedback")
def submit_feedback(req: FeedbackRequest, db: Session = Depends(get_db)) -> Dict[str, Any]:
    """Gửi phản hồi khi email bị phân loại sai."""
    email = db.query(EmailProcessedRecord).filter_by(id=req.email_id).first()
    if not email:
        raise HTTPException(status_code=404, detail="Email không tồn tại.")

    fb = ClassificationFeedbackRecord(
        email_id=req.email_id,
        classification_log_id=req.classification_log_id,
        predicted_folder=email.suggested_folder or req.predicted_folder or email.folder,
        corrected_folder=req.corrected_folder,
        feedback_type=req.feedback_type,
    )
    db.add(fb)

    # Nếu feedback là sửa lỗi → cập nhật email về folder đúng
    if req.feedback_type == "WRONG_FOLDER" and req.corrected_folder:
        previous_folder = email.folder
        email.folder = req.corrected_folder
        email.is_manually_classified = True
        result = ClassificationResult(
            status="MANUAL",
            folder_name=req.corrected_folder,
            method="MANUAL",
            reason="Người dùng sửa thư mục qua phản hồi phân loại.",
        )
        classification_worker._apply_result(email, result)
        classification_worker._save_log(
            email.id,
            previous_folder,
            result,
            db,
            email_subject=email.subject,
            sender=email.sender,
            sender_email=email.sender_email,
        )

    db.commit()
    return {
        "success": True,
        "message": "Đã ghi nhận phản hồi. Cảm ơn! Email được chuyển đúng folder.",
        "corrected_folder": req.corrected_folder,
    }


@router.patch("/emails/{email_id}/folder")
def move_email_folder(
    email_id: str,
    req: MoveFolderRequest,
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """
    Chuyển folder thủ công – kết quả thủ công luôn được ưu tiên cao nhất.
    Agent sẽ KHÔNG ghi đè trừ khi user yêu cầu force_reclassify.
    """
    email = db.query(EmailProcessedRecord).filter_by(id=email_id).first()
    if not email:
        raise HTTPException(status_code=404, detail="Email không tồn tại.")

    previous = email.folder
    email.folder = req.folder_name
    email.is_manually_classified = True
    email.classification_status = "MANUAL"
    email.classification_method = "MANUAL"
    email.classified_at = datetime.utcnow()
    email.suggested_folder = None
    db.commit()

    # Sync lên Gmail nếu có
    if email_id.startswith("gmail-"):
        try:
            if gmail_service.is_authenticated():
                gmail_service.add_label_to_message(email_id, req.folder_name)
        except Exception as exc:
            pass  # Non-critical

    # Save log
    sndr = email.sender or (
        f"{email.sender_name} <{email.sender_email}>"
        if email.sender_name and email.sender_email
        else (email.sender_name or email.sender_email)
    )
    log = ClassificationLogRecord(
        email_id=email_id,
        email_subject=email.subject,
        sender=sndr,
        sender_email=email.sender_email,
        previous_folder=previous,
        target_folder=req.folder_name,
        classification_method="MANUAL",
        status="MANUAL",
        reason="Người dùng chuyển folder thủ công.",
    )
    db.add(log)
    db.commit()

    return {
        "success": True,
        "email_id": email_id,
        "previous_folder": previous,
        "new_folder": req.folder_name,
        "is_manually_classified": True,
    }


@router.get("/emails/suggested")
def get_suggested_emails(
    limit: int = 20,
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """Lấy danh sách email đang chờ user xác nhận folder (status=SUGGESTED)."""
    emails = (
        db.query(EmailProcessedRecord)
        .filter(EmailProcessedRecord.classification_status == "SUGGESTED")
        .order_by(EmailProcessedRecord.classified_at.desc())
        .limit(limit)
        .all()
    )
    return {
        "total": len(emails),
        "items": [
            {
                "id": e.id,
                "subject": e.subject,
                "sender": e.sender,
                "sender_email": e.sender_email,
                "current_folder": e.folder,
                "suggested_folder": e.suggested_folder,
                "confidence": e.confidence_score,
                "received_time": e.received_time,
            }
            for e in emails
        ],
    }


@router.post("/emails/{email_id}/confirm")
def confirm_suggestion(
    email_id: str,
    req: ConfirmSuggestionRequest,
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """
    User xác nhận hoặc từ chối đề xuất folder của AI.
    accept=True → chuyển vào suggested_folder.
    accept=False + corrected_folder → chuyển vào folder đúng + lưu feedback.
    """
    email = db.query(EmailProcessedRecord).filter_by(id=email_id).first()
    if not email:
        raise HTTPException(status_code=404, detail="Email không tồn tại.")

    if email.classification_status != "SUGGESTED":
        raise HTTPException(status_code=400, detail="Email không ở trạng thái SUGGESTED.")

    previous_folder = email.folder
    if req.accept:
        target = email.suggested_folder
        if not target:
            raise HTTPException(status_code=400, detail="Không có suggested_folder để xác nhận.")
        email.folder = target
        email.is_manually_classified = True
        email.classification_status = "CLASSIFIED"
    else:
        target = req.corrected_folder or email.folder
        email.folder = target
        email.is_manually_classified = True
        email.classification_status = "MANUAL"
        email.classification_method = "MANUAL"
        # Lưu feedback để cải thiện AI lần sau
        fb = ClassificationFeedbackRecord(
            email_id=email_id,
            predicted_folder=email.suggested_folder,
            corrected_folder=target,
            feedback_type="WRONG_FOLDER",
        )
        db.add(fb)

    email.suggested_folder = None
    email.classified_at = datetime.utcnow()

    # Sync lên Gmail nếu email có ID gmail
    if email_id.startswith("gmail-") and target and target.upper() != "INBOX":
        try:
            if gmail_service.is_authenticated():
                gmail_service.add_label_to_message(email_id, target)
        except Exception as exc:
            pass

    # Lưu log cho xác nhận/từ chối
    sndr = email.sender or (
        f"{email.sender_name} <{email.sender_email}>"
        if email.sender_name and email.sender_email
        else (email.sender_name or email.sender_email)
    )
    log = ClassificationLogRecord(
        email_id=email_id,
        email_subject=email.subject,
        sender=sndr,
        sender_email=email.sender_email,
        previous_folder=previous_folder,
        target_folder=target,
        classification_method="MANUAL",
        status="CLASSIFIED" if req.accept else "MANUAL",
        reason=f"Người dùng {'chấp nhận đề xuất' if req.accept else 'từ chối đề xuất và gán thư mục: ' + target}.",
    )
    db.add(log)
    db.commit()

    return {
        "success": True,
        "email_id": email_id,
        "accepted": req.accept,
        "final_folder": email.folder,
    }
