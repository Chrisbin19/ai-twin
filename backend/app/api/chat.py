import json
import logging

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field

from app.api.auth import get_current_user
from app.rag.twin_agent import answer

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/twin", tags=["chat"])


class QuestionIn(BaseModel):
    question: str = Field(min_length=1, max_length=1000)


@router.post("/chat")
def chat(data: QuestionIn, user: dict = Depends(get_current_user)):
    """Answer from every expert's documents. Only experts get answers from PRIVATE ones."""
    question = data.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="question is required")

    try:
        # the role comes from the database, so a visitor can't ask for private documents
        result = answer(question, include_private=user["role"] == "expert")
    except Exception:
        logger.exception("Answering failed")
        raise HTTPException(status_code=502, detail="Unable to answer right now")

    # the chat page reads one JSON object per line
    events = [{"type": "text", "text": result["answer"]}, {"type": "done"}]
    return Response(
        "".join(json.dumps(event) + "\n" for event in events),
        media_type="application/x-ndjson",
    )
