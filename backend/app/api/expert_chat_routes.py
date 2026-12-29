from uuid import UUID

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query
from pydantic import BaseModel, Field

from app.api.auth import get_current_user
from app.core.expert_chats import (
    ChatClosed,
    ChatNotFound,
    NoExpert,
    NotForwardable,
    close_chat,
    forward_question,
    get_expert_chat,
    list_expert_chats,
    send_message,
)
from app.core.faqs import draft_faq

router = APIRouter(prefix="/twin/expert-chats", tags=["expert chat"])

MAX_ID = 2**63 - 1  # the largest message_id the database can hold


class ForwardIn(BaseModel):
    message_id: int = Field(ge=1, le=MAX_ID)  # the needs_expert reply from the AI twin


class MessageIn(BaseModel):
    content: str = Field(min_length=1, max_length=2000)


@router.post("", status_code=201)
def forward(data: ForwardIn, user: dict = Depends(get_current_user)):
    if user["role"] == "expert":
        raise HTTPException(status_code=403, detail="Experts can't forward questions")
    try:
        return {"conversation_id": forward_question(user["user_id"], data.message_id)}
    except NotForwardable:
        raise HTTPException(status_code=404, detail="This question can't be sent to an expert")
    except NoExpert:
        raise HTTPException(status_code=503, detail="No expert is available right now")


@router.get("")
def list_all(user: dict = Depends(get_current_user)):
    return list_expert_chats(user["user_id"])


@router.get("/{conversation_id}")
def read(
    conversation_id: UUID,
    after: int = Query(default=0, ge=0, le=MAX_ID),
    user: dict = Depends(get_current_user),
):
    try:
        return get_expert_chat(user["user_id"], conversation_id, after)
    except ChatNotFound:
        raise HTTPException(status_code=404, detail="Chat not found")


@router.post("/{conversation_id}/messages", status_code=201)
def send(conversation_id: UUID, data: MessageIn, user: dict = Depends(get_current_user)):
    content = data.content.strip()
    if not content:
        raise HTTPException(status_code=400, detail="message is required")
    try:
        return send_message(user["user_id"], conversation_id, content)
    except ChatNotFound:
        raise HTTPException(status_code=404, detail="Chat not found")
    except ChatClosed:
        raise HTTPException(status_code=409, detail="This chat is closed")


@router.post("/{conversation_id}/close", status_code=204)
def close(
    conversation_id: UUID, background: BackgroundTasks, user: dict = Depends(get_current_user)
):
    try:
        just_closed = close_chat(user["user_id"], conversation_id)
    except ChatNotFound:
        raise HTTPException(status_code=404, detail="Chat not found")
    if just_closed:
        background.add_task(draft_faq, conversation_id)  # after the reply, so closing isn't slower