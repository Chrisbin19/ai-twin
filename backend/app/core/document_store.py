# Save as: backend/app/core/document_store.py
"""List, change and delete an expert's documents.

A document is a row in PostgreSQL and its chunks in ChromaDB, so both change together.
Always check the expert, so nobody can change someone else's document.
"""
from uuid import UUID

from sqlalchemy import text

from app.core.database import engine
from app.rag import vector_store


def list_documents(expert_id: UUID) -> list[dict]:
    """Return the expert's documents, newest first."""
    query = text("""
        SELECT document_id, name, visibility, created_at FROM documents
        WHERE expert_id = :expert_id
        ORDER BY created_at DESC
    """)
    with engine.connect() as connection:
        rows = connection.execute(query, {"expert_id": expert_id}).mappings().all()
    return [dict(row) for row in rows]


def change_visibility(expert_id: UUID, document_id: UUID, visibility: str) -> dict | None:
    """Make a document PUBLIC or PRIVATE. Returns None if the expert has no such document."""
    query = text("""
        UPDATE documents SET visibility = :visibility, updated_at = CURRENT_TIMESTAMP
        WHERE document_id = :document_id AND expert_id = :expert_id
        RETURNING document_id, name, visibility, created_at
    """)
    # if ChromaDB fails, the change in PostgreSQL is undone
    with engine.begin() as connection:
        row = connection.execute(
            query,
            {"visibility": visibility, "document_id": document_id, "expert_id": expert_id},
        ).mappings().first()
        if row is None:
            return None
        vector_store.set_visibility(str(document_id), visibility)
    return dict(row)


def remove_document(expert_id: UUID, document_id: UUID) -> bool:
    """Delete a document and its chunks. Returns False if the expert has no such document."""
    query = text("""
        DELETE FROM documents
        WHERE document_id = :document_id AND expert_id = :expert_id
    """)
    # if ChromaDB fails, the row is kept, so the expert can try again
    with engine.begin() as connection:
        result = connection.execute(query, {"document_id": document_id, "expert_id": expert_id})
        if result.rowcount == 0:
            return False
        vector_store.delete_document(str(document_id))
    return True