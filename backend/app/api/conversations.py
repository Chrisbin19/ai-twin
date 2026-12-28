from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException

from app.api.auth import get_current_user
from app.core.conversations import delete_chat, get_messages, list_chats, owns_chat

router = APIRouter(prefix="/twin/conversations", tags=["chat"])


@router.get("")
def list_conversations(user: dict = Depends(get_current_user)):
    return list_chats(user["user_id"])


@router.get("/{conversation_id}/messages")
def list_messages(conversation_id: UUID, user: dict = Depends(get_current_user)):
    if not owns_chat(user["user_id"], conversation_id):
        raise HTTPException(status_code=404, detail="Chat not found")
    return get_messages(conversation_id)


@router.delete("/{conversation_id}", status_code=204)
def delete_conversation(conversation_id: UUID, user: dict = Depends(get_current_user)):
    if not delete_chat(user["user_id"], conversation_id):
        raise HTTPException(status_code=404, detail="Chat not found")
