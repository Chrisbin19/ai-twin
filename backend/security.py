
import os
from datetime import datetime, timedelta, timezone

import jwt
from dotenv import load_dotenv
from pwdlib import PasswordHash

load_dotenv()

JWT_SECRET = os.environ["JWT_SECRET"]
ALGORITHM = "HS256"

ACCESS_TOKEN_MINUTES = 15
REFRESH_TOKEN_DAYS = 7

password_hasher = PasswordHash.recommended()


def hash_password(password: str) -> str:
    return password_hasher.hash(password)


def verify_password(password: str, hashed: str) -> bool:
    return password_hasher.verify(password, hashed)


DUMMY_HASH = hash_password("not-a-real-password")


def create_access_token(user_id: str) -> str:
    expires = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_MINUTES
    )

    return jwt.encode(
        {
            "sub": user_id,
            "type": "access",
            "exp": expires
        },
        JWT_SECRET,
        algorithm=ALGORITHM
    )


def create_refresh_token(user_id: str) -> str:
    expires = datetime.now(timezone.utc) + timedelta(
        days=REFRESH_TOKEN_DAYS
    )

    return jwt.encode(
        {
            "sub": user_id,
            "type": "refresh",
            "exp": expires
        },
        JWT_SECRET,
        algorithm=ALGORITHM
    )


def read_token(token: str, expected_type: str) -> str | None:
    try:
        payload = jwt.decode(
            token,
            JWT_SECRET,
            algorithms=[ALGORITHM],
            options={"require": ["exp", "sub", "type"]}
        )

        if payload["type"] != expected_type:
            return None

        return payload["sub"]

    except jwt.InvalidTokenError:
        return None
