import json
import logging
from collections.abc import Iterator
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from app.api.auth import get_current_user
from app.rag.twin_agent import answer

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/twin", tags=["chat"])


class HistoryItem(BaseModel):
    role: Literal["user", "assistant"]
    text: str = Field(max_length=2000)


class QuestionIn(BaseModel):
    question: str = Field(min_length=1, max_length=1000)
    # the last messages of the current chat, oldest first; nothing is stored
    history: list[HistoryItem] = Field(default=[], max_length=6)


@router.post("/chat")
def chat(data: QuestionIn, user: dict = Depends(get_current_user)):
    """Answer from every expert's documents. Only experts get answers from PRIVATE ones."""
    question = data.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="question is required")

    try:
        # the role comes from the database, so a visitor can't ask for private documents
        result = answer(
            question,
            include_private=user["role"] == "expert",
            history=[item.model_dump() for item in data.history],
        )
    except Exception:
        logger.exception("Answering failed")
        raise HTTPException(status_code=502, detail="Unable to answer right now")

    return StreamingResponse(_event_lines(result), media_type="application/x-ndjson")


def _event_lines(result: dict) -> Iterator[str]:
    """Give the chat page one JSON object per line, as soon as each is ready."""
    yield _line({"type": "category", "category": result["category"]})
    try:
        for piece in result["pieces"]:
            yield _line({"type": "text", "text": piece})
    except Exception:
        # the reply has already started, so it is too late to send an error status
        logger.exception("Answering failed")
        yield _line({"type": "error"})
        return
    yield _line({"type": "done"})


def _line(event: dict) -> str:
    return json.dumps(event) + "\n"
