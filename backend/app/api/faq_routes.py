import logging
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, StringConstraints

from app.api.auth import get_current_user
from app.core.faqs import approve_faq, edit_faq, list_faqs, reject_faq, remove_faq

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/faqs", tags=["faqs"])


def require_expert(user: dict = Depends(get_current_user)) -> dict:
    if user["role"] != "expert":
        raise HTTPException(status_code=403, detail="Only experts can manage FAQs")
    return user


class FaqIn(BaseModel):
    # kept short, because the embedding model ignores the end of a long text
    question: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=300)]
    answer: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1500)]


@router.get("")
def list_all(user: dict = Depends(require_expert)):
    return list_faqs(user["user_id"])


@router.put("/{faq_id}")
def edit(faq_id: UUID, data: FaqIn, user: dict = Depends(require_expert)):
    try:
        faq = edit_faq(user["user_id"], faq_id, data.question, data.answer)
    except Exception:
        logger.exception("Editing the FAQ failed")
        raise HTTPException(status_code=500, detail="Couldn't save this FAQ")
    if faq is None:
        raise HTTPException(status_code=404, detail="FAQ not found")
    return faq


@router.post("/{faq_id}/approve")
def approve(faq_id: UUID, data: FaqIn, user: dict = Depends(require_expert)):
    try:
        faq = approve_faq(user["user_id"], faq_id, data.question, data.answer)
    except Exception:
        logger.exception("Approving the FAQ failed")
        raise HTTPException(status_code=500, detail="Couldn't approve this FAQ")
    if faq is None:
        raise HTTPException(status_code=404, detail="This FAQ isn't waiting for review")
    return faq


@router.post("/{faq_id}/reject", status_code=204)
def reject(faq_id: UUID, user: dict = Depends(require_expert)):
    if not reject_faq(user["user_id"], faq_id):
        raise HTTPException(status_code=404, detail="This FAQ isn't waiting for review")


@router.delete("/{faq_id}", status_code=204)
def delete(faq_id: UUID, user: dict = Depends(require_expert)):
    try:
        deleted = remove_faq(user["user_id"], faq_id)
    except Exception:
        logger.exception("Deleting the FAQ failed")
        raise HTTPException(status_code=500, detail="Couldn't delete this FAQ")
    if not deleted:
        raise HTTPException(status_code=404, detail="FAQ not found")
