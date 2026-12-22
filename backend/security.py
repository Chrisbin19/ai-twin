import os
from datetime import datetime, timedelta, timezone

import jwt
from dotenv import load_dotenv
from pwdlib import PasswordHash

load_dotenv()

JWT_SECRET = os.environ["JWT_SECRET"]
ALGORITHM = "HS256"
TOKEN_MINUTES = 60

password_hasher = PasswordHash.recommended()

def hash_password(password: str) -> str:
    return password_hasher.hash(password)

def verify_password(password: str, hashed: str) -> bool:
    return password_hasher.verify(password,hashed)

# Used when the email doesn't exist, so login takes about the same time
DUMMY_HASH = hash_password("not-a-real-password")


def create_token(user_id: str) -> str:
    expires = datetime.now(timezone.utc) + timedelta(minutes=TOKEN_MINUTES)
    return jwt.encode(
        {"sub": user_id, "exp": expires}, JWT_SECRET, algorithm=ALGORITHM
    )

def read_token(token: str) -> str | None:
    try:
        payload = jwt.decode(
            token,
            JWT_SECRET,
            algorithms=[ALGORITHM],
            options={"require": ["exp", "sub"]},
        )
        return payload["sub"]
    except jwt.InvalidTokenError:
        return None