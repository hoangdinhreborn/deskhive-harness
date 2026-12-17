"""Check the model-facing wire examples against the same parsers as production."""
import json

from app.agents.calendar_agent import CalendarEventSchema, calendar_agent
from app.llm.ollama import LLMResponse
from app.llm.prompts import SYSTEM_CALENDAR_PROMPT
from app.services.chat_runtime import CALENDAR_ITEMS, SYSTEM, TURN


def test_chat_prompt_examples_and_schema_match_runtime():
    instructions, schema = SYSTEM.rsplit("SCHEMA:\n", 1)
    assert json.loads(schema) == TURN.json_schema()
    examples = [line.split(": ", 1)[1] for line in instructions.splitlines() if line.startswith("Ví dụ ")]
    assert {TURN.validate_json(example).action for example in examples} == {"tool", "final"}


def test_calendar_example_works_with_both_schema_shapes(monkeypatch):
    example = SYSTEM_CALENDAR_PROMPT.splitlines()[-1]
    events = CALENDAR_ITEMS.validate_json(example)
    assert len(events) == 1

    def respond(*, system_prompt, **kwargs):
        schema = system_prompt.split("Schema mỗi phần tử:\n", 1)[1]
        assert json.loads(schema) == CalendarEventSchema.model_json_schema()
        return LLMResponse(raw=example, content=example)

    monkeypatch.setattr("app.agents.calendar_agent.chat_with_llm_safe", respond)
    result = calendar_agent.extract_and_schedule("Họp nhóm")
    assert result.extracted_events == [events[0].model_dump(mode="json")]
    assert result.drafts[0]["start_time"] == "09:00"
    assert result.drafts[0]["end_time"] == "10:30"
    assert not result.scheduled_events
