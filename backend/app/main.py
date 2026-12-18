from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import pool
from app.routes.diagnosis import router as diagnosis_router
from app.routes.measure import router as measure_router
from app.routes.pestordisease import router as pestordisease_router
from app.routes.plants import router as plants_router
from app.routes.symptoms import router as symptoms_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    await pool.open(wait=True, timeout=15)
    yield
    await pool.close()


app = FastAPI(
    title="Plant Pests & Diseases API",
    version="0.2.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(diagnosis_router)
app.include_router(plants_router)
app.include_router(symptoms_router)
app.include_router(pestordisease_router)
app.include_router(measure_router)


@app.get("/")
def read_root():
    return {"status": "API is running"}
