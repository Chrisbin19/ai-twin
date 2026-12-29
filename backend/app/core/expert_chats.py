"""Chats between a user and one expert, started from a question the AI twin couldn't answer.

Always check the user, so nobody can reach someone else's chat.
"""
from uuid import UUID

from sqlalchemy import text

from app.core.database import engine

TITLE_LENGTH = 80  # the size of the title column

# the expert with the fewest open chats, or a random one if there is a tie
# :user_id is who asked the question, because nobody can be their own expert
PICK_EXPERT = text("""
    SELECT u.user_id
    FROM users u
    LEFT JOIN conversations c ON c.expert_id = u.user_id
        AND c.conversation_type = 'EXPERT' AND c.status = 'ACTIVE'
    WHERE u.role = 'expert' AND u.user_id <> :user_id
    GROUP BY u.user_id
    ORDER BY COUNT(c.conversation_id), RANDOM()
    LIMIT 1
""")


class NotForwardable(Exception):
    """The reply isn't the user's, or the AI twin didn't mark it as needs_expert."""


class NoExpert(Exception):
    """There is no expert to send the question to."""


class ChatNotFound(Exception):
    """The chat doesn't exist, or this person isn't in it."""


class ChatClosed(Exception):
    """The chat is closed, so it takes no more messages."""


def forward_question(user_id: UUID, message_id: int) -> UUID:
    """Start a chat with an expert from a needs_expert reply. Returns the chat's id.

    Forwarding the same reply again returns the chat it already started.
    """
    # the question is the user's last message before the reply
    find_question = text("""
        SELECT question.content
        FROM messages reply
        JOIN conversations chat ON chat.conversation_id = reply.conversation_id
        JOIN messages question ON question.conversation_id = reply.conversation_id
            AND question.role = 'user' AND question.message_id < reply.message_id
        WHERE reply.message_id = :message_id
            AND reply.role = 'assistant' AND reply.category = 'needs_expert'
            AND chat.user_id = :user_id AND chat.conversation_type = 'CHATBOT'
        ORDER BY question.message_id DESC
        LIMIT 1
    """)
    find_chat = text("SELECT conversation_id FROM conversations WHERE forwarded_from = :message_id")
    create_chat = text("""
        INSERT INTO conversations (user_id, expert_id, conversation_type, title, forwarded_from)
        VALUES (:user_id, :expert_id, 'EXPERT', :title, :message_id)
        ON CONFLICT (forwarded_from) DO NOTHING
        RETURNING conversation_id
    """)
    # copied, so the expert still has the question if the user deletes the AI chat
    add_question = text("""
        INSERT INTO messages (conversation_id, role, content)
        VALUES (:conversation_id, 'user', :content)
    """)

    with engine.begin() as connection:
        question = connection.execute(
            find_question, {"message_id": message_id, "user_id": user_id}
        ).scalar_one_or_none()
        if question is None:
            raise NotForwardable

        existing = connection.execute(find_chat, {"message_id": message_id}).scalar_one_or_none()
        if existing:
            return existing

        expert_id = connection.execute(PICK_EXPERT, {"user_id": user_id}).scalar_one_or_none()
        if expert_id is None:
            raise NoExpert

        conversation_id = connection.execute(
            create_chat,
            {
                "user_id": user_id,
                "expert_id": expert_id,
                "title": " ".join(question.split())[:TITLE_LENGTH],
                "message_id": message_id,
            },
        ).scalar_one_or_none()
        if conversation_id is None:  # a second click created it a moment ago
            return connection.execute(find_chat, {"message_id": message_id}).scalar_one()

        connection.execute(
            add_question, {"conversation_id": conversation_id, "content": question}
        )
    return conversation_id


def list_expert_chats(person_id: UUID, limit: int = 50) -> list[dict]:
    """Return the chats this person is in, as the user or the expert. Open chats come first.

    last_role tells who wrote last: 'user' means the expert hasn't replied yet.
    """
    query = text("""
        SELECT c.conversation_id, c.title, c.status, c.created_at, c.updated_at,
            u.username AS user_name, e.username AS expert_name,
            last.role AS last_role, last.content AS last_message
        FROM conversations c
        JOIN users u ON u.user_id = c.user_id
        JOIN users e ON e.user_id = c.expert_id
        LEFT JOIN LATERAL (
            SELECT role, content FROM messages m
            WHERE m.conversation_id = c.conversation_id
            ORDER BY m.message_id DESC
            LIMIT 1
        ) last ON TRUE
        WHERE c.conversation_type = 'EXPERT' AND (c.user_id = :me OR c.expert_id = :me)
        ORDER BY c.status = 'ACTIVE' DESC, c.updated_at DESC
        LIMIT :limit
    """)
    with engine.connect() as connection:
        rows = connection.execute(query, {"me": person_id, "limit": limit}).mappings().all()
    return [dict(row) for row in rows]


def get_expert_chat(person_id: UUID, conversation_id: UUID, after: int = 0) -> dict:
    """Return the chat and its messages, oldest first.

    after is the last message_id the page already has, so only newer ones are sent.
    """
    find_chat = text("""
        SELECT c.conversation_id, c.title, c.status, c.closed_at,
            CASE WHEN c.closed_by = c.expert_id THEN 'expert'
                 WHEN c.closed_by = c.user_id THEN 'user' END AS closed_by,
            u.username AS user_name, e.username AS expert_name
        FROM conversations c
        JOIN users u ON u.user_id = c.user_id
        JOIN users e ON e.user_id = c.expert_id
        WHERE c.conversation_id = :conversation_id AND c.conversation_type = 'EXPERT'
            AND (c.user_id = :me OR c.expert_id = :me)
    """)
    find_messages = text("""
        SELECT message_id, role, content, created_at FROM messages
        WHERE conversation_id = :conversation_id AND message_id > :after
        ORDER BY message_id
    """)
    with engine.connect() as connection:
        chat = connection.execute(
            find_chat, {"conversation_id": conversation_id, "me": person_id}
        ).mappings().first()
        if chat is None:
            raise ChatNotFound
        messages = connection.execute(
            find_messages, {"conversation_id": conversation_id, "after": after}
        ).mappings().all()
    return {**chat, "messages": [dict(message) for message in messages]}


def send_message(person_id: UUID, conversation_id: UUID, content: str) -> dict:
    """Add a message from the user or the expert, whichever this person is in the chat."""
    add_message = text("""
        INSERT INTO messages (conversation_id, role, content)
        VALUES (:conversation_id, :role, :content)
        RETURNING message_id, role, content, created_at
    """)
    touch_chat = text("""
        UPDATE conversations SET updated_at = CURRENT_TIMESTAMP
        WHERE conversation_id = :conversation_id
    """)
    with engine.begin() as connection:
        chat = _lock_chat(connection, person_id, conversation_id)
        if chat["status"] != "ACTIVE":
            raise ChatClosed
        message = connection.execute(
            add_message,
            {
                "conversation_id": conversation_id,
                "role": "expert" if chat["is_expert"] else "user",
                "content": content,
            },
        ).mappings().one()
        connection.execute(touch_chat, {"conversation_id": conversation_id})
    return dict(message)


def close_chat(person_id: UUID, conversation_id: UUID) -> bool:
    """Close the chat for good. Returns False if it was already closed, which changes nothing."""
    query = text("""
        UPDATE conversations
        SET status = 'CLOSED', closed_by = :me,
            closed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
        WHERE conversation_id = :conversation_id
    """)
    with engine.begin() as connection:
        chat = _lock_chat(connection, person_id, conversation_id)
        if chat["status"] != "ACTIVE":
            return False
        connection.execute(query, {"conversation_id": conversation_id, "me": person_id})
    return True


def _lock_chat(connection, person_id: UUID, conversation_id: UUID) -> dict:
    """Find the chat and hold it until the transaction ends.

    This way a message can't slip in while the other person is closing the chat.
    """
    query = text("""
        SELECT status, expert_id = :me AS is_expert FROM conversations
        WHERE conversation_id = :conversation_id AND conversation_type = 'EXPERT'
            AND (user_id = :me OR expert_id = :me)
        FOR UPDATE
    """)
    chat = connection.execute(
        query, {"conversation_id": conversation_id, "me": person_id}
    ).mappings().first()
    if chat is None:
        raise ChatNotFound
    return dict(chat)