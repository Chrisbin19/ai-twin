"""Save, list, read and delete a user's chats with the AI twin.

Always check the user, so nobody can reach someone else's chat.
"""
import json
from uuid import UUID

from sqlalchemy import text

from app.core.database import engine

TITLE_LENGTH = 80  # the size of the title column


def owns_chat(user_id: UUID, conversation_id: UUID) -> bool:
    query = text("""
        SELECT 1 FROM conversations
        WHERE conversation_id = :conversation_id AND user_id = :user_id
            AND conversation_type = 'CHATBOT'
    """)
    with engine.connect() as connection:
        row = connection.execute(
            query, {"conversation_id": conversation_id, "user_id": user_id}
        ).first()
    return row is not None


def save_exchange(
    user_id: UUID,
    conversation_id: UUID | None,
    question: str,
    reply: str,
    category: str,
    sources: list[dict],
) -> tuple[UUID, int]:
    """Save a question and its reply. Creates the chat if conversation_id is None.

    Returns the chat's id and the reply's message_id.
    """
    create_chat = text("""
        INSERT INTO conversations (user_id, title) VALUES (:user_id, :title)
        RETURNING conversation_id
    """)
    touch_chat = text("""
        UPDATE conversations SET updated_at = CURRENT_TIMESTAMP
        WHERE conversation_id = :conversation_id AND user_id = :user_id
            AND conversation_type = 'CHATBOT'
        RETURNING conversation_id
    """)
    add_question = text("""
        INSERT INTO messages (conversation_id, role, content)
        VALUES (:conversation_id, 'user', :question)
    """)
    add_reply = text("""
        INSERT INTO messages (conversation_id, role, category, content, sources)
        VALUES (:conversation_id, 'assistant', :category, :reply, CAST(:sources AS JSONB))
        RETURNING message_id
    """)

    # everything is saved together, or nothing is
    with engine.begin() as connection:
        if conversation_id is None:
            title = " ".join(question.split())[:TITLE_LENGTH]
            conversation_id = connection.execute(
                create_chat, {"user_id": user_id, "title": title}
            ).scalar_one()
        else:
            # fails if the chat was deleted while the reply was being written
            connection.execute(
                touch_chat, {"conversation_id": conversation_id, "user_id": user_id}
            ).scalar_one()
        # the question is saved first, so it gets the lower message_id
        connection.execute(
            add_question, {"conversation_id": conversation_id, "question": question}
        )
        message_id = connection.execute(
            add_reply,
            {
                "conversation_id": conversation_id,
                "category": category,
                "reply": reply,
                "sources": json.dumps(sources),
            },
        ).scalar_one()
    return conversation_id, message_id


def list_chats(user_id: UUID, limit: int = 30) -> list[dict]:
    """Return the user's latest chats, last used first."""
    query = text("""
        SELECT conversation_id, title, updated_at FROM conversations
        WHERE user_id = :user_id AND conversation_type = 'CHATBOT'
        ORDER BY updated_at DESC
        LIMIT :limit
    """)
    with engine.connect() as connection:
        rows = connection.execute(query, {"user_id": user_id, "limit": limit}).mappings().all()
    return [dict(row) for row in rows]


def get_messages(conversation_id: UUID) -> list[dict]:
    """Return a chat's messages, oldest first. Check owns_chat() before calling this.

    expert_chat_id is set on a reply that was already forwarded to an expert.
    """
    query = text("""
        SELECT m.message_id, m.role, m.category, m.content, m.sources, m.created_at,
            expert_chat.conversation_id AS expert_chat_id
        FROM messages m
        LEFT JOIN conversations expert_chat ON expert_chat.forwarded_from = m.message_id
        WHERE m.conversation_id = :conversation_id
        ORDER BY m.message_id
    """)
    with engine.connect() as connection:
        rows = connection.execute(query, {"conversation_id": conversation_id}).mappings().all()
    return [dict(row) for row in rows]


def delete_chat(user_id: UUID, conversation_id: UUID) -> bool:
    """Delete a chat and its messages. Returns False if the user has no such chat."""
    query = text("""
        DELETE FROM conversations
        WHERE conversation_id = :conversation_id AND user_id = :user_id
            AND conversation_type = 'CHATBOT'
    """)
    with engine.begin() as connection:
        result = connection.execute(
            query, {"conversation_id": conversation_id, "user_id": user_id}
        )
    return result.rowcount > 0