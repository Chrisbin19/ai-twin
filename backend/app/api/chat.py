import json
import logging
from collections.abc import Iterator
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from app.api.auth import get_current_user
from app.core.conversations import owns_chat, save_exchange
from app.rag.twin_agent import answer

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/twin", tags=["chat"])


class HistoryItem(BaseModel):
    role: Literal["user", "assistant"]
    text: str = Field(max_length=2000)


class QuestionIn(BaseModel):
    question: str = Field(min_length=1, max_length=1000)
    # the last messages of the current chat, oldest first, so they needn't be read from the database
    history: list[HistoryItem] = Field(default=[], max_length=6)
    conversation_id: UUID | None = None  # None starts a new chat


@router.post("/chat")
def chat(data: QuestionIn, user: dict = Depends(get_current_user)):
    """Answer from every expert's documents. Only experts get answers from PRIVATE ones."""
    question = data.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="question is required")
    if data.conversation_id and not owns_chat(user["user_id"], data.conversation_id):
        raise HTTPException(status_code=404, detail="Chat not found")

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

    return StreamingResponse(
        _event_lines(result, question, user["user_id"], data.conversation_id),
        media_type="application/x-ndjson",
    )


def _event_lines(
    result: dict, question: str, user_id: UUID, conversation_id: UUID | None
) -> Iterator[str]:
    """Give the chat page one JSON object per line, as soon as each is ready."""
    reply = ""
    message_id = None
    yield _line({"type": "category", "category": result["category"]})
    try:
        for piece in result["pieces"]:
            reply += piece
            yield _line({"type": "text", "text": piece})
    except Exception:
        # the reply has already started, so it is too late to send an error status
        logger.exception("Answering failed")
        yield _line({"type": "error"})
        return

    if result["sources"]:
        yield _line({"type": "sources", "sources": result["sources"]})

    # the whole answer has been sent, so saving can't delay it; stopped replies never get here
    try:
        conversation_id, message_id = save_exchange(
            user_id, conversation_id, question, reply, result["category"], result["sources"]
        )
    except Exception:
        logger.exception("Saving the chat failed")
    yield _line(
        {
            "type": "done",
            "conversation_id": str(conversation_id) if conversation_id else None,
            "message_id": message_id,
        }
    )


def _line(event: dict) -> str:
    return json.dumps(event) + "\n"
