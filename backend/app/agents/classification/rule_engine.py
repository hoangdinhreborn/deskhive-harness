"""
Rule-based Agent
-----------------
Phân loại email dựa trên các điều kiện xác định trước (không dùng LLM).
Hỗ trợ: EMAIL, KEYWORD, DOMAIN, SUBJECT, RECIPIENT rule types.
Toán tử: CONTAINS, EQUALS, STARTS_WITH, ENDS_WITH, NOT_CONTAINS.
"""
from __future__ import annotations

import logging
import re
from dataclasses import dataclass, field
from typing import List, Optional

logger = logging.getLogger(__name__)


@dataclass
class RuleResult:
    matched: bool
    folder_id: Optional[str] = None
    folder_name: Optional[str] = None
    matched_rule_ids: List[str] = field(default_factory=list)
    priority: int = 0
    method: str = "RULE_BASED"
    reason: str = ""


@dataclass
class FolderRuleMatch:
    folder_id: str
    folder_name: str
    priority: int
    matched_rule_ids: List[str]
    auto_classify: bool
    ai_enabled: bool


class RuleEngine:
    """
    Deterministic rule engine – chạy trước khi gọi AI Agent.
    Input: email dict + danh sách EmailFolderRuleRecord
    Output: RuleResult với folder phù hợp nhất (hoặc None)
    """

    # Mapping operator string -> callable(field_value, rule_value) -> bool
    _OPERATORS = {
        "CONTAINS":     lambda v, t: t.lower() in v.lower(),
        "EQUALS":       lambda v, t: v.lower() == t.lower(),
        "STARTS_WITH":  lambda v, t: v.lower().startswith(t.lower()),
        "ENDS_WITH":    lambda v, t: v.lower().endswith(t.lower()),
        "NOT_CONTAINS": lambda v, t: t.lower() not in v.lower(),
    }

    # ------------------------------------------------------------------ helpers

    @staticmethod
    def _extract_field(email_data: dict, rule_type: str) -> str:
        """Trích xuất trường tương ứng từ email dict cho rule type."""
        sender_email = (email_data.get("sender_email") or "").strip().lower()
        subject = (email_data.get("subject") or "").strip()
        body = (email_data.get("body") or email_data.get("body_text") or "").strip()

        mapping = {
            "EMAIL":    sender_email,
            "DOMAIN":   sender_email.split("@")[-1] if "@" in sender_email else "",
            "SUBJECT":  subject,
            "KEYWORD":  f"{subject} {body}",
            "RECIPIENT": (
                " ".join(filter(None, [
                    email_data.get("to", ""),
                    email_data.get("cc", ""),
                ]))
            ),
        }
        return mapping.get(rule_type, f"{subject} {body}")

    @staticmethod
    def _normalize(text: str) -> str:
        """Chuẩn hóa khoảng trắng."""
        return re.sub(r"\s+", " ", text).strip()

    def _match_sender_rule(self, sender_email: str, pattern: str) -> bool:
        """Hỗ trợ wildcard sender pattern: *@domain.com hoặc exact match."""
        pattern = pattern.strip().lower()
        sender_email = sender_email.strip().lower()
        if pattern.startswith("*@"):
            domain = pattern[2:]
            return sender_email.endswith(f"@{domain}")
        return sender_email == pattern

    # ------------------------------------------------------------------ core

    def _evaluate_single_rule(self, email_data: dict, rule_record, rule_operator: str = "OR") -> bool:
        """
        Đánh giá một rule record (EmailFolderRuleRecord) với email dict.
        Hỗ trợ cả dạng mới (rule_type, operator, value) và dạng cũ (keywords_json, senders_json).
        """
        # Dạng mới: rule có rule_type, operator, value rõ ràng
        rule_type = getattr(rule_record, "rule_type", None)
        operator = getattr(rule_record, "operator", "CONTAINS")
        value = getattr(rule_record, "value", None)

        if rule_type and value:
            field_value = self._extract_field(email_data, rule_type)
            field_value = self._normalize(field_value)
            op_fn = self._OPERATORS.get(operator, self._OPERATORS["CONTAINS"])
            if rule_type == "EMAIL":
                return self._match_sender_rule(
                    email_data.get("sender_email", ""), value
                )
            return op_fn(field_value, value)

        # Dạng cũ: keywords_json + senders_json (backward compatible)
        keywords = rule_record.get_keywords() if hasattr(rule_record, "get_keywords") else []
        senders = rule_record.get_senders() if hasattr(rule_record, "get_senders") else []
        keywords = [self._normalize(kw).lower() for kw in keywords if kw.strip()]
        senders = [sender for sender in senders if sender.strip()]

        sender_email = (email_data.get("sender_email") or "").strip().lower()
        subject = (email_data.get("subject") or "").strip()
        body = (email_data.get("body") or "").strip()
        combined_text = self._normalize(f"{subject} {body}").lower()

        matches = []
        aggregate = all if rule_operator == "AND" else any
        if keywords:
            matches.append(aggregate(kw in combined_text for kw in keywords))
        if senders:
            matches.append(any(self._match_sender_rule(sender_email, sender) for sender in senders))
        return bool(matches) and aggregate(matches)

    def evaluate_folder(self, email_data: dict, folder_record, rules: list) -> bool:
        """
        Đánh giá xem email có khớp với folder (theo operator AND/OR) không.
        rules: danh sách rule records thuộc folder này.
        """
        rule_operator = getattr(folder_record, "rule_operator", "OR")
        active_rules = [r for r in rules if getattr(r, "is_active", True)]

        if not active_rules:
            # Fallback: dùng keywords/senders trên folder record trực tiếp
            return self._evaluate_single_rule(email_data, folder_record, rule_operator)

        results = [self._evaluate_single_rule(email_data, r) for r in active_rules]
        if rule_operator == "AND":
            return all(results)
        return any(results)

    def classify(self, email_data: dict, folder_records: list) -> list[FolderRuleMatch]:
        """
        Phân loại email qua tất cả folder rules.
        Trả về danh sách FolderRuleMatch (đã sắp xếp theo priority giảm dần).
        Chỉ tính folder có rule_enabled=True.
        """
        matches: list[FolderRuleMatch] = []

        for folder in folder_records:
            if not getattr(folder, "rule_enabled", True):
                continue

            # Lấy rules thuộc folder (nếu folder record tự chứa keywords/senders thì dùng trực tiếp)
            folder_rules = getattr(folder, "_rules", [])
            matched = self.evaluate_folder(email_data, folder, folder_rules)

            if matched:
                matches.append(FolderRuleMatch(
                    folder_id=folder.id,
                    folder_name=folder.folder_name,
                    priority=getattr(folder, "priority", 0),
                    matched_rule_ids=[],  # Will be filled if using granular rules
                    auto_classify=getattr(folder, "auto_classify", True),
                    ai_enabled=getattr(folder, "ai_enabled", True),
                ))

        # Sort by priority descending
        matches.sort(key=lambda m: m.priority, reverse=True)
        return matches


rule_engine = RuleEngine()
