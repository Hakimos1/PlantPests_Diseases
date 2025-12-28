import psycopg
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.config import settings
import backend.database as database

from backend.routes.diagnosis import router as diagnosis_router
from backend.routes.plants import router as plants_router
from backend.routes.symptoms import router as symptoms_router
from backend.routes.pestordisease import router as pestordisease_router
from backend.routes.measure import router as measure_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    print("Connecting with PostgreSQL...")
    try:
        database.conn = await psycopg.AsyncConnection.connect(settings.database_url)
        print("Database Connection established.")
    except Exception as e:
        print(f"Error with DB Connection: {e}")
        raise e

    yield

    print("Closing PostgreSQL-Connection...")
    if database.conn is not None:
        await database.conn.close()
        print("Connection closed.")


app = FastAPI(
    title="Plant AI Diagnosis API",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(diagnosis_router)
app.include_router(plants_router)
app.include_router(symptoms_router)
app.include_router(pestordisease_router)
app.include_router(measure_router)

@app.get("/")
def read_root():
    return {"status": "API is running", "connection_status": "OK, if startup succeeded"}