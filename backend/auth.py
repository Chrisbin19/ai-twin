from uuid import UUID

from fastapi import APIRouter, HTTPException,Response
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from database import engine
from security import (
    DUMMY_HASH, TOKEN_MINUTES, create_token, hash_password, verify_password
)

router = APIRouter(prefix="/auth", tags=["auth"])

class SignupIn(BaseModel):
    username: str = Field(min_length=3, max_length=50, pattern=r"^[A-Za-z0-9_]+$")
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)

class UserOut(BaseModel):
    user_id: UUID
    username: str
    email: EmailStr

@router.post("/signup", response_model=UserOut, status_code=201)
def signup(data: SignupIn):
    query = text("""
        INSERT INTO users (username, email, password_hash)
        VALUES (:username, :email, :password_hash)
        RETURNING user_id, username, email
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
        raise HTTPException(status_code=409, detail="Username or email already taken")
    return dict(row)

class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(max_length=128)


@router.post("/login", response_model=UserOut)
def login(data: LoginIn, response: Response):
    query = text("""
        SELECT user_id, username, email, password_hash
        FROM users WHERE email = :email
    """)
    with engine.connect() as connection:
        user = connection.execute(
            query, {"email": data.email.lower()}
        ).mappings().first()

    valid = verify_password(
        data.password, user["password_hash"] if user else DUMMY_HASH
    )
    if user is None or not valid:
        raise HTTPException(status_code=401, detail="Wrong email or password")

    response.set_cookie(
        "ai_twin_token",
        create_token(str(user["user_id"])),
        max_age=TOKEN_MINUTES * 60,
        httponly=True,
        samesite="lax",
        secure=False,  # change to True when deployed with HTTPS
    )
    return dict(user)