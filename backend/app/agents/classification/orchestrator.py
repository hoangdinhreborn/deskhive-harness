"""
Classification Orchestrator
-----------------------------
Thành phần điều phối trung tâm – single decision point cho toàn bộ flow phân loại email.
Chiến lược: Rule-first, AI-fallback.

Quy trình:
1. Rule-based Agent đánh giá tất cả folder.
2. Nếu có 1 folder khớp → dùng ngay.
3. Nếu nhiều folder khớp cùng priority cao nhất → AI phân xử.
4. Nếu không có folder nào khớp → AI phân tích.
5. AI confidence >= 0.85 + auto_classify=True → CLASSIFIED.
6. AI confidence 0.60-0.84 → SUGGESTED (cần user xác nhận).
7. AI confidence < 0.60 hoặc lỗi → UNCLASSIFIED (giữ Inbox).
8. Email đã được phân loại thủ công (is_manually_classified=True) → KHÔNG ghi đè.
"""
from __future__ import annotations

import logging
import time
from dataclasses import dataclass, field
from datetime import datetime
from typing import List, Optional

from .rule_engine import rule_engine, FolderRuleMatch
from .ai_classifier import ai_classifier, AIClassificationResult

logger = logging.getLogger(__name__)

# Confidence thresholds (configurable)
CONFIDENCE_AUTO_CLASSIFY = 0.85   # >= này → tự động phân loại
CONFIDENCE_SUGGEST = 0.60         # >= này (nhưng < auto) → đề xuất


@dataclass
class ClassificationResult:
    status: str                         # CLASSIFIED | SUGGESTED | UNCLASSIFIED | FAILED | MANUAL
    folder_name: Optional[str] = None
    folder_id: Optional[str] = None
    method: Optional[str] = None       # RULE_BASED | AI_BASED | MANUAL
    confidence: Optional[float] = None
    reason: str = ""
    detected_intent: str = ""
    matched_rule_ids: List[str] = field(default_factory=list)
    processing_time_ms: int = 0
    error: Optional[str] = None
    auto_classify: bool = True         # Có thực sự di chuyển email hay chỉ ghi log


class ClassificationOrchestrator:
    """
    Điều phối Rule-based Agent và AI Agent.
    Chỉ class này được phép quyết định folder cuối cùng.
    Không AI nào được tự cập nhật folder trong DB – phải qua đây.
    """

    def classify(
        self,
        email_data: dict,
        folder_records: list,
        feedback_examples: Optional[List[dict]] = None,
    ) -> ClassificationResult:
        """
        Phân loại một email.
        email_data: dict với các key: id, sender_email, subject, body, is_manually_classified
        folder_records: list[EmailFolderRuleRecord] của user, đã load từ DB
        feedback_examples: list các ví dụ phân loại đúng để inject vào AI prompt
        """
        t0 = time.perf_counter()

        # Guard: email đã được phân loại thủ công → không ghi đè
        if email_data.get("is_manually_classified"):
            return ClassificationResult(
                status="MANUAL",
                folder_name=email_data.get("folder", "INBOX"),
                method="MANUAL",
                reason="Email đã được người dùng phân loại thủ công.",
            )

        if not folder_records:
            return ClassificationResult(
                status="UNCLASSIFIED",
                reason="Không có folder rule nào được cấu hình.",
                processing_time_ms=int((time.perf_counter() - t0) * 1000),
            )

        # ── STEP 1: Rule-based Agent ──────────────────────────────────
        rule_matches: List[FolderRuleMatch] = rule_engine.classify(email_data, folder_records)

        if rule_matches:
            top_priority = rule_matches[0].priority
            top_matches = [m for m in rule_matches if m.priority == top_priority]

            if len(top_matches) == 1:
                # Chỉ 1 folder khớp → dùng ngay, không cần AI
                winner = top_matches[0]
                return ClassificationResult(
                    status="CLASSIFIED" if winner.auto_classify else "SUGGESTED",
                    folder_name=winner.folder_name,
                    folder_id=winner.folder_id,
                    method="RULE_BASED",
                    confidence=1.0,
                    reason=f"Khớp rule tại folder '{winner.folder_name}' (priority={winner.priority}).",
                    matched_rule_ids=winner.matched_rule_ids,
                    processing_time_ms=int((time.perf_counter() - t0) * 1000),
                    auto_classify=winner.auto_classify,
                )

            # Nhiều folder cùng priority → AI phân xử trong số đó
            logger.info(
                f"Nhiều folder khớp cùng priority={top_priority}: "
                f"{[m.folder_name for m in top_matches]}. Gọi AI phân xử."
            )
            ai_candidate_records = [
                r for r in folder_records
                if r.id in {m.folder_id for m in top_matches} and getattr(r, "ai_enabled", True)
            ]
            if not ai_candidate_records:
                # AI bị tắt cho tất cả → chọn folder đầu tiên (theo thứ tự DB)
                winner = top_matches[0]
                return ClassificationResult(
                    status="CLASSIFIED" if winner.auto_classify else "SUGGESTED",
                    folder_name=winner.folder_name,
                    folder_id=winner.folder_id,
                    method="RULE_BASED",
                    confidence=0.9,
                    reason=f"Chọn folder đầu tiên '{winner.folder_name}' (AI bị tắt, cùng priority).",
                    matched_rule_ids=winner.matched_rule_ids,
                    processing_time_ms=int((time.perf_counter() - t0) * 1000),
                    auto_classify=winner.auto_classify,
                )

            return self._run_ai_classification(
                email_data=email_data,
                ai_folder_records=ai_candidate_records,
                folder_records=folder_records,
                feedback_examples=feedback_examples,
                t0=t0,
            )

        # ── STEP 2: Không có rule nào khớp → AI phân tích toàn bộ ───
        ai_enabled_folders = [r for r in folder_records if getattr(r, "ai_enabled", True)]
        if not ai_enabled_folders:
            return ClassificationResult(
                status="UNCLASSIFIED",
                reason="Không khớp rule, và AI bị tắt cho tất cả folder.",
                processing_time_ms=int((time.perf_counter() - t0) * 1000),
            )

        return self._run_ai_classification(
            email_data=email_data,
            ai_folder_records=ai_enabled_folders,
            folder_records=folder_records,
            feedback_examples=feedback_examples,
            t0=t0,
        )

    def _run_ai_classification(
        self,
        email_data: dict,
        ai_folder_records: list,
        folder_records: list,
        feedback_examples: Optional[List[dict]],
        t0: float,
    ) -> ClassificationResult:
        """Gọi AI Agent và áp dụng confidence threshold logic."""
        ai_result: AIClassificationResult = ai_classifier.classify(
            email_data=email_data,
            folder_records=ai_folder_records,
            feedback_examples=feedback_examples,
        )

        if ai_result.error and not ai_result.folder_id:
            return ClassificationResult(
                status="FAILED",
                reason=f"AI Agent gặp lỗi: {ai_result.error}",
                method="AI_BASED",
                processing_time_ms=int((time.perf_counter() - t0) * 1000),
                error=ai_result.error,
            )

        # Xác định auto_classify từ folder record
        auto_classify = True
        if ai_result.folder_id:
            for r in folder_records:
                if str(r.id) == ai_result.folder_id:
                    auto_classify = getattr(r, "auto_classify", True)
                    break

        if ai_result.confidence >= CONFIDENCE_AUTO_CLASSIFY and ai_result.folder_id:
            status = "CLASSIFIED" if auto_classify else "SUGGESTED"
            return ClassificationResult(
                status=status,
                folder_name=ai_result.folder_name,
                folder_id=ai_result.folder_id,
                method="AI_BASED",
                confidence=ai_result.confidence,
                reason=ai_result.reason,
                detected_intent=ai_result.detected_intent,
                processing_time_ms=int((time.perf_counter() - t0) * 1000),
                auto_classify=auto_classify,
            )

        elif ai_result.confidence >= CONFIDENCE_SUGGEST and ai_result.folder_id:
            return ClassificationResult(
                status="SUGGESTED",
                folder_name=ai_result.folder_name,
                folder_id=ai_result.folder_id,
                method="AI_BASED",
                confidence=ai_result.confidence,
                reason=ai_result.reason,
                detected_intent=ai_result.detected_intent,
                processing_time_ms=int((time.perf_counter() - t0) * 1000),
                auto_classify=False,  # Luôn hỏi user khi confidence trung bình
            )

        else:
            return ClassificationResult(
                status="UNCLASSIFIED",
                method="AI_BASED",
                confidence=ai_result.confidence,
                reason=ai_result.reason or "AI không đủ tự tin để phân loại email này.",
                detected_intent=ai_result.detected_intent,
                processing_time_ms=int((time.perf_counter() - t0) * 1000),
            )


classification_orchestrator = ClassificationOrchestrator()
