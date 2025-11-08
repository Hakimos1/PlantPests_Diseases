from fastapi import FastAPI
from contextlib import asynccontextmanager
import psycopg
from config import settings

conn = None

@asynccontextmanager
async def lifespan(app: FastAPI):
    print("Connecting with PostgreSQL...")
    global conn
    try:
        conn = await psycopg.AsyncConnection.connect(
         settings.database_url
        )
        print("Database Connection established.")
    except Exception as e:
        print(f"Error with DB Connection: {e}")
        raise e

    yield  # start of fastapi

    print("Closing PostgreSQL-Connection...")
    await conn.close()
    print("Connection closed.")


app = FastAPI(
    title="Plant AI Diagnosis API",
    version="0.1.0",
    lifespan=lifespan
)

@app.get("/")
def read_root():
    return {"status": "API is running", "connection_status": "OK, if startup succeeded"}