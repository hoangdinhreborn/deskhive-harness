import json
from datetime import datetime, timedelta
from uuid import uuid4

import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.api.chat import get_saved_chat_turn, project_chat
from app.database.database import Base
from app.database.models import CalendarDraftRecord, ChatMessageRecord, ChatSessionRecord, ProjectRecord
from app.llm.ollama import LLMResponse
from app.schemas.chat import ChatRequest


@pytest.mark.parametrize("tools", [[], ["update_calendar_draft_time"]])
def test_time_followup_updates_existing_draft_with_eight_recent_messages(monkeypatch, tools):
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)
    request = "cỡ 8h đi"
    model_inputs = []

    with Session(engine) as db:
        project = ProjectRecord(title="Dự án")
        db.add(project)
        db.flush()
        session = ChatSessionRecord(project_id=project.id, title="Lịch họp")
        db.add(session)
        db.flush()
        draft = CalendarDraftRecord(
            project_id=project.id, session_id=session.id,
            draft_json=json.dumps({"title": "Bàn giao", "date": "2026-12-06"}),
        )
        db.add(draft)
        for index in range(12):
            db.add(ChatMessageRecord(
                session_id=session.id, role="user" if index % 2 == 0 else "ai",
                content=str(index), created_at=datetime(2026, 12, 2) + timedelta(seconds=index),
            ))
        db.commit()
        replies = iter([
            {"action": "tool", "calls": [{"name": "propose_calendar_drafts", "request_quote": request}]},
            {"action": "tool", "calls": [{"name": "update_calendar_draft_time", "draft_id": draft.id,
                                          "request_quote": request, "start_time": "20:00"}]},
            {"action": "final", "blocks": [{"claims": [{
                "kind": "explanation", "text": "Giờ bắt đầu 20:00. Cần bổ sung giờ kết thúc.",
            }]}]},
        ])

        def fake_model(*, message, **kwargs):
            model_inputs.append(json.loads(message))
            return LLMResponse(raw="", content=json.dumps(next(replies)))

        monkeypatch.setattr("app.services.chat_runtime.daily_overview", lambda *_: None)
        monkeypatch.setattr("app.services.chat_runtime.chat_with_llm_safe", fake_model)
        response = project_chat(ChatRequest(message=request, session_id=session.id, tools=tools), project.id, db)

        assert [entry["content"] for entry in model_inputs[0]["history_untrusted"]] == [str(index) for index in range(4, 12)]
        assert model_inputs[1]["tool_results_untrusted"][0]["result"]["error"]["code"] == "time_followup"
        assert model_inputs[2]["tool_results_untrusted"][-1]["result"]["draft_previews"][0]["start_time"] == "20:00"
        assert db.query(CalendarDraftRecord).count() == 1
        updated = json.loads(draft.draft_json)
        assert (updated["title"], updated["date"], updated["start_time"], updated["end_time"]) == (
            "Bàn giao", "2026-12-06", "20:00", "",
        )
        assert response.calendar_data["drafts"][0]["id"] == draft.id
        assert draft.revision == 2


def test_explicit_time_update_lists_project_drafts_and_updates_named_draft(monkeypatch):
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)

    def unexpected_model_call(**_):
        pytest.fail("An incomplete calendar update should be resolved by the backend")

    monkeypatch.setattr("app.services.chat_runtime.chat_with_llm_safe", unexpected_model_call)
    with Session(engine) as db:
        project = ProjectRecord(title="Dự án")
        other_project = ProjectRecord(title="Dự án khác")
        db.add_all([project, other_project])
        db.flush()
        current = ChatSessionRecord(project_id=project.id, title="Chat đang mở")
        original = ChatSessionRecord(project_id=project.id, title="Chat có nháp")
        db.add_all([current, original])
        db.flush()
        draft = CalendarDraftRecord(project_id=project.id, session_id=original.id,
                                    draft_json='{"title":"Bàn giao","date":"2026-12-06"}')
        other_draft = CalendarDraftRecord(project_id=project.id,
                                          draft_json='{"title":"Bàn giao","date":"2026-12-07"}')
        foreign_draft = CalendarDraftRecord(project_id=other_project.id,
                                            draft_json='{"title":"Dự án khác","date":"2026-12-08"}')
        db.add_all([draft, other_draft, foreign_draft])
        db.commit()

        turn_id = uuid4()
        request = ChatRequest(message="/Đổi giờ nháp lịch đổi thời gian họp", session_id=current.id,
                              tools=["update_calendar_draft_time"], turn_id=turn_id)
        response = project_chat(request, project.id, db)

        assert "Có 2 nháp lịch phù hợp" in response.response
        assert "Bàn giao (06/12/2026)" in response.response
        assert "Bàn giao (07/12/2026)" in response.response
        assert "Dự án khác" not in response.response
        assert response.calendar_data is None
        recovered = get_saved_chat_turn(turn_id, project.id, db)
        assert recovered.session.id == current.id
        assert recovered.messages[-1].id == str(turn_id)
        assert recovered.messages[-1].content == response.response
        with pytest.raises(HTTPException) as exc:
            get_saved_chat_turn(turn_id, other_project.id, db)
        assert exc.value.status_code == 404

        response = project_chat(request.model_copy(update={
            "message": "Đổi giờ nháp Bàn giao ngày 07/12/2026", "turn_id": None,
        }), project.id, db)
        assert "ghi tên nháp cùng giờ mới" in response.response
        assert response.calendar_data is None
        assert draft.revision == 1

        message = "Đổi giờ bắt đầu của Bàn giao ngày 07/12/2026 sang 15:00"
        replies = iter([
            {"action": "tool", "calls": [{"name": "update_calendar_draft_time", "draft_id": other_draft.id,
                                          "request_quote": message, "start_time": "15:00"}]},
            {"action": "final", "blocks": [{"claims": [{"kind": "explanation", "text": "Đã đổi giờ."}]}]},
        ])

        def fake_model(*, message, **kwargs):
            candidates = json.loads(message)["editable_calendar_drafts"]
            assert [item["id"] for item in candidates] == [other_draft.id]
            return LLMResponse(raw="", content=json.dumps(next(replies)))

        monkeypatch.setattr("app.services.chat_runtime.daily_overview", lambda *_: None)
        monkeypatch.setattr("app.services.chat_runtime.chat_with_llm_safe", fake_model)
        updated_turn_id = uuid4()
        updated = project_chat(request.model_copy(update={"message": message, "turn_id": updated_turn_id}), project.id, db)

        assert updated.calendar_data["drafts"][0]["id"] == other_draft.id
        assert other_draft.revision == 2
        assert draft.revision == foreign_draft.revision == 1
        assert db.query(CalendarDraftRecord).count() == 3
        persisted = get_saved_chat_turn(updated_turn_id, project.id, db).messages[-1].calendar_drafts
        assert persisted[0]["id"] == other_draft.id
        assert persisted[0]["draft"]["start_time"] == "15:00"
