"""
Hybrid Email Classification Agent
----------------------------------
Module tổ hợp Rule-based Agent + AI Agent để phân loại email.
Entry-point chính: ClassificationOrchestrator
"""
from .orchestrator import ClassificationOrchestrator, ClassificationResult
from .rule_engine import RuleEngine, RuleResult
from .ai_classifier import AIClassifier, AIClassificationResult

__all__ = [
    "ClassificationOrchestrator",
    "ClassificationResult",
    "RuleEngine",
    "RuleResult",
    "AIClassifier",
    "AIClassificationResult",
]

