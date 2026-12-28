# Save as: backend/app/api/document_routes.py
import logging
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.api.auth import get_current_user
from app.core.document_store import change_visibility, list_documents, remove_document

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/documents", tags=["documents"])


def require_expert(user: dict = Depends(get_current_user)) -> dict:
    if user["role"] != "expert":
        raise HTTPException(status_code=403, detail="Only experts can manage documents")
    return user


class VisibilityIn(BaseModel):
    visibility: Literal["PUBLIC", "PRIVATE"]


@router.get("")
def list_all(user: dict = Depends(require_expert)):
    return list_documents(user["user_id"])


@router.patch("/{document_id}")
def update_visibility(
    document_id: UUID, data: VisibilityIn, user: dict = Depends(require_expert)
):
    try:
        document = change_visibility(user["user_id"], document_id, data.visibility)
    except Exception:
        logger.exception("Changing the visibility failed")
        raise HTTPException(status_code=500, detail="Couldn't change this document")
    if document is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return document


@router.delete("/{document_id}", status_code=204)
def delete(document_id: UUID, user: dict = Depends(require_expert)):
    try:
        deleted = remove_document(user["user_id"], document_id)
    except Exception:
        logger.exception("Deleting the document failed")
        raise HTTPException(status_code=500, detail="Couldn't delete this document")
    if not deleted:
        raise HTTPException(status_code=404, detail="Document not found")