from fastapi import FastAPI
from sqlalchemy import text
from app.core.database import engine
from app.api.auth import router as auth_router
from app.api.chat import router as chat_router
from app.api.conversations import router as conversations_router
from app.api.documents import router as documents_router
from app.api.expert_chat_routes import router as expert_chat_router
from app.api.faq_routes import router as faq_router
from app.api.users import router as users_router
from app.api.documents import router as documents_router
from app.api.document_routes import router as document_router

app=FastAPI()

from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],  # your React address
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(documents_router)
app.include_router(chat_router)
app.include_router(conversations_router)
app.include_router(expert_chat_router)
app.include_router(users_router)
app.include_router(document_router)
app.include_router(faq_router)

@app.get("/")
def home():
    return "first page"

@app.get("/db-check")
def db_check():
    with engine.connect() as connection:
        result=connection.execute(text("SELECT 1"))
    return "database connected"