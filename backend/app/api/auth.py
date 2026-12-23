
import hashlib
from datetime import datetime, timedelta, timezone
from uuid import UUID

from fastapi import APIRouter, HTTPException, Response, Cookie, Depends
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

    valid = verify_password(
        data.password,
        user["password_hash"] if user else DUMMY_HASH
    )

    if user is None or not valid:
        raise HTTPException(
            status_code=401,
            detail="Wrong email or password"
        )

    user_id = str(user["user_id"])

    access_token = create_access_token(user_id)
    refresh_token = create_refresh_token(user_id)

    with engine.begin() as connection:
        save_refresh_token(connection, user_id, refresh_token)

    set_auth_cookies(response, access_token, refresh_token)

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

    return response
