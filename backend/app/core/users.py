"""List users, change their role and remove them. Only for admins: check that before calling these."""
from uuid import UUID

from sqlalchemy import text

from app.core.database import engine
from app.core.expert_chats import PICK_EXPERT, NoExpert
from app.rag.vector_store import delete_expert_documents


class UserNotFound(Exception):
    """There is no user with this id."""


class UserIsAdmin(Exception):
    """Admins can't be changed or removed here, so nobody can lock every admin out."""


def list_users() -> list[dict]:
    """Return every user, newest first, with what would be affected by changing them."""
    query = text("""
        SELECT u.user_id, u.username, u.email, u.role, u.created_at,
            (SELECT COUNT(*) FROM documents d WHERE d.expert_id = u.user_id) AS document_count,
            (SELECT COUNT(*) FROM conversations c
                WHERE c.expert_id = u.user_id AND c.status = 'ACTIVE') AS open_chat_count,
            (SELECT COUNT(*) FROM conversations c
                WHERE c.expert_id = u.user_id AND c.status = 'CLOSED') AS closed_chat_count
        FROM users u
        ORDER BY u.created_at DESC, u.user_id
    """)
    with engine.connect() as connection:
        rows = connection.execute(query).mappings().all()
    return [dict(row) for row in rows]


def change_role(user_id: UUID, role: str) -> None:
    """Make someone a visitor or an expert. Their documents stay in the knowledge base.

    An expert who becomes a visitor hands their open chats to other experts.
    Raises NoExpert, and changes nothing, if there is nobody to take them.
    """
    with engine.begin() as connection:
        _lock_user(connection, user_id)
        _set_role(connection, user_id, role)


def remove_user(user_id: UUID) -> None:
    """Delete a user for good, with their own chats, their documents and the chats they closed.

    Open chats with visitors go to other experts first, as in change_role().
    """
    with engine.begin() as connection:
        _lock_user(connection, user_id)
        _set_role(connection, user_id, "visitor")
        for statement in (
            "DELETE FROM conversations WHERE expert_id = :user_id",  # only closed ones are left
            "DELETE FROM faq_entries WHERE expert_id = :user_id",
            "DELETE FROM documents WHERE expert_id = :user_id",
            "UPDATE audit_logs SET actor_id = NULL WHERE actor_id = :user_id",
            "DELETE FROM users WHERE user_id = :user_id",  # also deletes their chats and logins
        ):
            connection.execute(text(statement), {"user_id": user_id})
        # last, so if this fails the database changes are undone too
        delete_expert_documents(str(user_id))


def make_admin(email: str) -> bool:
    """Make an existing user an admin. Returns False if nobody uses this email.

    An expert hands over their open chats first, as in change_role().
    """
    find_user = text("SELECT user_id, role FROM users WHERE email = :email")
    with engine.begin() as connection:
        user = connection.execute(find_user, {"email": email.strip().lower()}).first()
        if user is None:
            return False
        if user.role != "admin":
            _lock_user(connection, user.user_id)
            _set_role(connection, user.user_id, "admin")
    return True


def _lock_user(connection, user_id: UUID) -> None:
    """Hold the user, and every expert, until the transaction ends.

    This way two experts can't hand their chats to each other while both are being changed.
    """
    query = text("""
        SELECT user_id, role FROM users
        WHERE user_id = :user_id OR role = 'expert'
        ORDER BY user_id
        FOR UPDATE
    """)
    rows = connection.execute(query, {"user_id": user_id}).all()
    role = next((row.role for row in rows if row.user_id == user_id), None)
    if role is None:
        raise UserNotFound
    if role == "admin":
        raise UserIsAdmin


def _set_role(connection, user_id: UUID, role: str) -> None:
    connection.execute(
        text("""
            UPDATE users SET role = :role, updated_at = CURRENT_TIMESTAMP
            WHERE user_id = :user_id
        """),
        {"user_id": user_id, "role": role},
    )
    if role == "expert":
        return

    open_chats = connection.execute(
        text("""
            SELECT conversation_id, user_id FROM conversations
            WHERE expert_id = :user_id AND status = 'ACTIVE'
        """),
        {"user_id": user_id},
    ).all()
    # one at a time, so the chats are shared out evenly
    for chat in open_chats:
        new_expert = connection.execute(
            PICK_EXPERT, {"user_id": chat.user_id}
        ).scalar_one_or_none()
        if new_expert is None:
            raise NoExpert
        connection.execute(
            text("""
                UPDATE conversations SET expert_id = :expert_id
                WHERE conversation_id = :conversation_id
            """),
            {"expert_id": new_expert, "conversation_id": chat.conversation_id},
        )
