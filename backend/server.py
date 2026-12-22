from fastapi import FastAPI
from sqlalchemy import text
from database import engine
from auth import router as auth_router

app=FastAPI()

app.include_router(auth_router)

@app.get("/")
def home():
    return "first page"

@app.get("/db-check")
def db_check():
    with engine.connect() as connection:
        result=connection.execute(text("SELECT 1"))
    return "database connected"