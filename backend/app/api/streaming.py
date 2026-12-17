import asyncio
import json
import logging
from typing import Any, Callable

from fastapi import HTTPException
from fastapi.responses import StreamingResponse

from app.services.llm_settings import LLMError

logger = logging.getLogger(__name__)


def streamed_json(work: Callable[[], Any], *, error_message: str) -> StreamingResponse:
    def run():
        try:
            return {"result": work()}
        except (HTTPException, LLMError) as exc:
            detail = exc.detail if isinstance(exc, HTTPException) else str(exc)
            return {"status": exc.status_code, "detail": detail}
        except Exception:
            logger.exception("Streamed request failed")
            return {"status": 500, "detail": error_message}

    async def body():
        worker = asyncio.create_task(asyncio.to_thread(run))
        # JSON permits leading whitespace while the worker prepares the result.
        while not worker.done():
            yield "\n"
            await asyncio.wait({worker}, timeout=5)
        yield json.dumps(worker.result(), ensure_ascii=False)

    return StreamingResponse(body(), media_type="application/json",
                             headers={"Cache-Control": "no-store", "X-Accel-Buffering": "no"})
