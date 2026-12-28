import logging
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.api.auth import get_current_user
from app.core.expert_chats import NoExpert
from app.core.users import UserIsAdmin, UserNotFound, change_role, list_users, remove_user

logger = logging.getLogger(__name__)


def require_admin(user: dict = Depends(get_current_user)) -> None:
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Only admins can manage users")


# every route here is for admins only
router = APIRouter(prefix="/users", tags=["users"], dependencies=[Depends(require_admin)])

NOT_FOUND = HTTPException(status_code=404, detail="This user no longer exists")
IS_ADMIN = HTTPException(status_code=403, detail="Admin accounts can't be changed here")
NO_EXPERT = HTTPException(
    status_code=409,
    detail="No other expert can take over their open chats. Make someone else an expert first.",
)


class RoleIn(BaseModel):
    role: Literal["visitor", "expert"]  # admins are only made with scripts/make_admin.py


@router.get("")
def list_all():
    return list_users()


@router.patch("/{user_id}", status_code=204)
def update_role(user_id: UUID, data: RoleIn):
    try:
        change_role(user_id, data.role)
    except UserNotFound:
        raise NOT_FOUND
    except UserIsAdmin:
        raise IS_ADMIN
    except NoExpert:
        raise NO_EXPERT


@router.delete("/{user_id}", status_code=204)
def remove(user_id: UUID):
    try:
        remove_user(user_id)
    except UserNotFound:
        raise NOT_FOUND
    except UserIsAdmin:
        raise IS_ADMIN
    except NoExpert:
        raise NO_EXPERT
    except Exception:
        logger.exception("Removing user %s failed", user_id)
        raise HTTPException(status_code=500, detail="Unable to remove this user")
