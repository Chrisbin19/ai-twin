import hashlib
import os
import re
import secrets
from datetime import datetime, timedelta, timezone
from uuid import UUID

from fastapi import APIRouter, HTTPException, Response, Cookie, Depends
from google.auth.exceptions import GoogleAuthError, TransportError
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from app.core.database import engine
from app.core.security import (
    DUMMY_HASH,
    ACCESS_TOKEN_MINUTES,
    REFRESH_TOKEN_DAYS,
    create_access_token,
    create_refresh_token,
    hash_password,
    verify_password,
    read_token,
)

router = APIRouter(prefix="/auth", tags=["auth"])


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def set_auth_cookies(response: Response, access_token: str, refresh_token: str):
    response.set_cookie(
        "ai_twin_access",
        access_token,
        max_age=ACCESS_TOKEN_MINUTES * 60,
        httponly=True,
        samesite="lax",
        secure=False,
        path="/"
    )

    response.set_cookie(
        "ai_twin_refresh",
        refresh_token,
        max_age=REFRESH_TOKEN_DAYS * 24 * 60 * 60,
        httponly=True,
        samesite="lax",
        secure=False,
        path="/"
    )


def save_refresh_token(connection, user_id: str, token: str):
    expires_at = (
        datetime.now(timezone.utc) + timedelta(days=REFRESH_TOKEN_DAYS)
    ).replace(tzinfo=None)

    connection.execute(
        text("""
            INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
            VALUES (:user_id, :token_hash, :expires_at)
        """),
        {
            "user_id": user_id,
            "token_hash": hash_token(token),
            "expires_at": expires_at
        }
    )


def start_session(response: Response, user_id: str):
    """Log the user in: save a refresh token and set both cookies."""
    access_token = create_access_token(user_id)
    refresh_token = create_refresh_token(user_id)

    with engine.begin() as connection:
        save_refresh_token(connection, user_id, refresh_token)

    set_auth_cookies(response, access_token, refresh_token)


class SignupIn(BaseModel):
    username: str = Field(
        min_length=3,
        max_length=50,
        pattern=r"^[A-Za-z0-9_]+$"
    )
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class UserOut(BaseModel):
    user_id: UUID
    username: str
    email: EmailStr
    role:str


@router.post("/signup", response_model=UserOut, status_code=201)
def signup(data: SignupIn):
    query = text("""
        INSERT INTO users (username, email, password_hash)
        VALUES (:username, :email, :password_hash)
        RETURNING user_id, username, email, role
    """)

    values = {
        "username": data.username.lower(),
        "email": data.email.lower(),
        "password_hash": hash_password(data.password),
    }

    try:
        with engine.begin() as connection:
            row = connection.execute(query, values).mappings().one()
    except IntegrityError:
        raise HTTPException(
            status_code=409,
            detail="Username or email already taken"
        )

    return dict(row)


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(max_length=128)


@router.post("/login", response_model=UserOut)
def login(data: LoginIn, response: Response):
    query = text("""
        SELECT user_id, username, email, password_hash, role
        FROM users
        WHERE email = :email
    """)

    with engine.connect() as connection:
        user = connection.execute(
            query,
            {"email": data.email.lower()}
        ).mappings().first()

    # Google-only accounts have no password, so they can't log in here
    password_hash = user["password_hash"] if user else None
    valid = verify_password(data.password, password_hash or DUMMY_HASH)

    if password_hash is None or not valid:
        raise HTTPException(
            status_code=401,
            detail="Wrong email or password"
        )

    start_session(response, str(user["user_id"]))

    return {
        "user_id": user["user_id"],
        "username": user["username"],
        "email": user["email"],
        "role": user["role"]
    }


class GoogleIn(BaseModel):
    credential: str = Field(max_length=4096)
    # Only sent when connecting Google to an account that already has a password
    password: str | None = Field(default=None, max_length=128)
    # True only on the register page, so logging in never creates an account
    allow_signup: bool = False


def read_google_token(credential: str) -> dict:
    client_id = os.getenv("GOOGLE_CLIENT_ID")
    if not client_id:
        # Without it, tokens made for other apps would be accepted
        raise HTTPException(status_code=503, detail="Google login is not set up")

    try:
        info = id_token.verify_oauth2_token(
            credential,
            google_requests.Request(),
            client_id,
            clock_skew_in_seconds=10
        )
    except TransportError:
        raise HTTPException(status_code=503, detail="Can't reach Google")
    except (ValueError, GoogleAuthError):
        raise HTTPException(status_code=401, detail="Google login failed")

    if not info.get("email") or not info.get("email_verified"):
        raise HTTPException(status_code=401, detail="Google email is not verified")

    return info


def find_google_user(google_sub: str, email: str):
    """The user with this Google account, or else the one with this email."""
    query = text("""
        SELECT user_id, username, email, password_hash, role, google_sub
        FROM users
        WHERE google_sub = :google_sub OR email = :email
        ORDER BY CASE WHEN google_sub = :google_sub THEN 0 ELSE 1 END
        LIMIT 1
    """)

    with engine.connect() as connection:
        return connection.execute(
            query,
            {"google_sub": google_sub, "email": email}
        ).mappings().first()


def connect_google(user, google_sub: str, password: str | None):
    """Add Google to an existing account, once its password has been checked."""
    if user["password_hash"] is None or user["google_sub"] is not None:
        raise HTTPException(
            status_code=409,
            detail="This email uses a different Google account"
        )

    if password is None:
        raise HTTPException(status_code=409, detail="password_required")

    if not verify_password(password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Wrong password")

    with engine.begin() as connection:
        connection.execute(
            text("UPDATE users SET google_sub = :google_sub WHERE user_id = :user_id"),
            {"google_sub": google_sub, "user_id": user["user_id"]}
        )


def create_google_user(google_sub: str, email: str, name: str):
    """Create a user without a password. The role is the table's default, as in signup."""
    base = re.sub(r"[^a-z0-9]+", "_", name.lower()).strip("_")[:40]
    if len(base) < 3:
        base = "user"

    query = text("""
        INSERT INTO users (username, email, google_sub)
        VALUES (:username, :email, :google_sub)
        RETURNING user_id, username, email, role
    """)

    for attempt in range(5):
        username = base if attempt == 0 else f"{base}_{secrets.token_hex(3)}"
        try:
            with engine.begin() as connection:
                return connection.execute(
                    query,
                    {"username": username, "email": email, "google_sub": google_sub}
                ).mappings().one()
        except IntegrityError:
            # Usually the username is taken. A double click may also have just made this user.
            user = find_google_user(google_sub, email)
            if user is not None and user["google_sub"] == google_sub:
                return user

    raise HTTPException(status_code=409, detail="Couldn't create the account")


@router.post("/google", response_model=UserOut)
def google_login(data: GoogleIn, response: Response):
    """Log in or sign up with Google."""
    info = read_google_token(data.credential)
    google_sub = info["sub"]
    email = info["email"].lower()

    user = find_google_user(google_sub, email)

    if user is None:
        if not data.allow_signup:
            raise HTTPException(status_code=404, detail="not_registered")
        user = create_google_user(google_sub, email, info.get("name") or "")
    elif user["google_sub"] != google_sub:
        connect_google(user, google_sub, data.password)

    start_session(response, str(user["user_id"]))

    return {
        "user_id": user["user_id"],
        "username": user["username"],
        "email": user["email"],
        "role": user["role"]
    }


def get_current_user(
    ai_twin_access: str | None = Cookie(default=None)
):
    user_id = (
        read_token(ai_twin_access, "access")
        if ai_twin_access else None
    )

    if user_id is None:
        raise HTTPException(status_code=401, detail="Not logged in")

    query = text("""
        SELECT user_id, username, email, role
        FROM users
        WHERE user_id = :user_id
    """)

    with engine.connect() as connection:
        user = connection.execute(
            query,
            {"user_id": user_id}
        ).mappings().first()

    if user is None:
        raise HTTPException(status_code=401, detail="Not logged in")

    return dict(user)


@router.get("/me")
def me(user: dict = Depends(get_current_user)):
    return user


@router.post("/refresh")
def refresh(
    response: Response,
    ai_twin_refresh: str | None = Cookie(default=None)
):
    if not ai_twin_refresh:
        raise HTTPException(status_code=401, detail="Refresh token missing")

    user_id = read_token(ai_twin_refresh, "refresh")

    if user_id is None:
        raise HTTPException(status_code=401, detail="Invalid refresh token")

    new_access_token = create_access_token(user_id)
    new_refresh_token = create_refresh_token(user_id)

    # Check and rotate the refresh token in one transaction.
    with engine.begin() as connection:
        stored_token = connection.execute(
            text("""
                SELECT token_id
                FROM refresh_tokens
                WHERE token_hash = :token_hash
                  AND user_id = :user_id
                  AND revoked = FALSE
                  AND expires_at > CURRENT_TIMESTAMP
                FOR UPDATE
            """),
            {
                "token_hash": hash_token(ai_twin_refresh),
                "user_id": user_id
            }
        ).first()

        if stored_token is None:
            raise HTTPException(
                status_code=401,
                detail="Refresh token expired or revoked"
            )

        connection.execute(
            text("""
                UPDATE refresh_tokens
                SET revoked = TRUE
                WHERE token_id = :token_id
            """),
            {"token_id": stored_token.token_id}
        )

        save_refresh_token(connection, user_id, new_refresh_token)

    set_auth_cookies(response, new_access_token, new_refresh_token)

    return {"message": "Token refreshed successfully"}


@router.post("/logout", status_code=204)
def logout(
    response: Response,
    ai_twin_refresh: str | None = Cookie(default=None)
):
    if ai_twin_refresh:
        with engine.begin() as connection:
            connection.execute(
                text("""
                    UPDATE refresh_tokens
                    SET revoked = TRUE
                    WHERE token_hash = :token_hash
                """),
                {"token_hash": hash_token(ai_twin_refresh)}
            )

    response.delete_cookie(
        "ai_twin_access",
        httponly=True,
        samesite="lax",
        secure=False,
        path="/"
    )

    response.delete_cookie(
        "ai_twin_refresh",
        httponly=True,
        samesite="lax",
        secure=False,
        path="/"
    )