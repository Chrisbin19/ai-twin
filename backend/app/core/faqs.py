"""Draft FAQs from closed expert chats, and let the expert review them.

An approved FAQ is a row in PostgreSQL and an entry in ChromaDB, so both change together.
Pending and rejected ones are never in ChromaDB, so the AI twin can't use them.
Always check the expert, so nobody can change someone else's FAQ.
"""
import logging
from uuid import UUID

from sqlalchemy import text

from app.core.database import engine
from app.rag import vector_store
from app.rag.faq_writer import write_faq

logger = logging.getLogger(__name__)

COLUMNS = "faq_id, conversation_id, question, answer, status, created_at, updated_at"


def draft_faq(conversation_id: UUID) -> None:
    """Save a PENDING FAQ from a closed expert chat, if its answer is useful for everyone.

    Runs in the background after the chat is closed, so a failure is only logged.
    """
    find_messages = text("""
        SELECT m.role, m.content FROM messages m
        JOIN conversations c ON c.conversation_id = m.conversation_id
        WHERE c.conversation_id = :conversation_id
            AND c.conversation_type = 'EXPERT' AND c.status = 'CLOSED'
        ORDER BY m.message_id
    """)
    # reads the expert from the chat; saves nothing if the chat was deleted in the meantime
    add_faq = text("""
        INSERT INTO faq_entries (expert_id, conversation_id, question, answer)
        SELECT expert_id, conversation_id, :question, :answer FROM conversations
        WHERE conversation_id = :conversation_id
        ON CONFLICT (conversation_id) DO NOTHING
    """)
    try:
        with engine.connect() as connection:
            rows = connection.execute(
                find_messages, {"conversation_id": conversation_id}
            ).mappings().all()
        # no connection is held while the LLM is working
        faq = write_faq([dict(row) for row in rows])
        if faq is None:
            return
        with engine.begin() as connection:
            connection.execute(add_faq, {"conversation_id": conversation_id, **faq})
    except Exception:
        logger.exception("Drafting an FAQ failed for chat %s", conversation_id)


def list_faqs(expert_id: UUID) -> list[dict]:
    """Return the expert's pending and approved FAQs, newest first."""
    query = text(f"""
        SELECT {COLUMNS} FROM faq_entries
        WHERE expert_id = :expert_id AND status <> 'REJECTED'
        ORDER BY created_at DESC, faq_id
    """)
    with engine.connect() as connection:
        rows = connection.execute(query, {"expert_id": expert_id}).mappings().all()
    return [dict(row) for row in rows]


def edit_faq(expert_id: UUID, faq_id: UUID, question: str, answer: str) -> dict | None:
    """Change the text. Returns None if the expert has no such pending or approved FAQ."""
    query = text(f"""
        UPDATE faq_entries
        SET question = :question, answer = :answer, updated_at = CURRENT_TIMESTAMP
        WHERE faq_id = :faq_id AND expert_id = :expert_id AND status <> 'REJECTED'
        RETURNING {COLUMNS}
    """)
    return _save(query, expert_id, faq_id, question, answer)


def approve_faq(expert_id: UUID, faq_id: UUID, question: str, answer: str) -> dict | None:
    """Save the reviewed text and let the AI twin use it. Returns None if it isn't pending."""
    query = text(f"""
        UPDATE faq_entries
        SET question = :question, answer = :answer, status = 'APPROVED',
            updated_at = CURRENT_TIMESTAMP
        WHERE faq_id = :faq_id AND expert_id = :expert_id AND status = 'PENDING'
        RETURNING {COLUMNS}
    """)
    return _save(query, expert_id, faq_id, question, answer)


def reject_faq(expert_id: UUID, faq_id: UUID) -> bool:
    """Hide a pending FAQ for good. Returns False if it isn't pending."""
    query = text("""
        UPDATE faq_entries SET status = 'REJECTED', updated_at = CURRENT_TIMESTAMP
        WHERE faq_id = :faq_id AND expert_id = :expert_id AND status = 'PENDING'
    """)
    with engine.begin() as connection:
        result = connection.execute(query, {"faq_id": faq_id, "expert_id": expert_id})
    return result.rowcount > 0


def remove_faq(expert_id: UUID, faq_id: UUID) -> bool:
    """Delete an FAQ, so the AI twin stops using it. Returns False if there is no such FAQ."""
    query = text("DELETE FROM faq_entries WHERE faq_id = :faq_id AND expert_id = :expert_id")
    # if ChromaDB fails, the row is kept, so the expert can try again
    with engine.begin() as connection:
        result = connection.execute(query, {"faq_id": faq_id, "expert_id": expert_id})
        if result.rowcount == 0:
            return False
        vector_store.delete_faq(str(faq_id))
    return True


def _save(query, expert_id: UUID, faq_id: UUID, question: str, answer: str) -> dict | None:
    # if ChromaDB fails, the change in PostgreSQL is undone
    with engine.begin() as connection:
        row = connection.execute(
            query,
            {"expert_id": expert_id, "faq_id": faq_id, "question": question, "answer": answer},
        ).mappings().first()
        if row is None:
            return None
        if row["status"] == "APPROVED":
            vector_store.save_faq(str(faq_id), str(expert_id), question, answer)
    return dict(row)
