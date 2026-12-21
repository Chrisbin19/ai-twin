from uuid import UUID

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from database import engine
from security import hash_password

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