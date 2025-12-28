import psycopg
from config import settings
from fastapi import FastAPI, Depends, Query
from contextlib import asynccontextmanager
import database
from database import get_db_connection
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
from typing import Optional

conn = None

class PlantOut(BaseModel):
    plant_id: int
    common_name: str
    scientific_name: str | None = None
    plant_type: str | None = None

class SymptomOut(BaseModel):
    symptom_id: int
    description: str
    location: str | None = None
    appearance: str | None = None
    color: str | None = None

class PoDOut(BaseModel):
    pest_disease_id: int
    name : str
    scientific_name: str | None = None
    type: str
    description: str | None = None
    image_url: str | None = None

class MeasureOut(BaseModel):
    measure_id: int
    title: str
    category: str | None = None
    details: str | None = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    print("Connecting with PostgreSQL...")
    try:
        database.conn = await psycopg.AsyncConnection.connect(
            settings.database_url
        )
        print("Database Connection established.")
    except Exception as e:
        print(f"Error with DB Connection: {e}")
        raise e

    yield  # start of fastapi

    print("Closing PostgreSQL-Connection...")
    if database.conn is not None:
        await database.conn.close()
        print("Connection closed.")



app = FastAPI(
    title="Plant AI Diagnosis API",
    version="0.1.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"status": "API is running", "connection_status": "OK, if startup succeeded"}

@app.get("/plants", response_model=list[PlantOut])
async def get_plants(
    query: str = Query("", max_length=50),
    limit: int = 10,
    conn = Depends(get_db_connection),
):
    q = query.strip().lower()
    like = f"%{q}%"

    sql = """
        SELECT plant_id, common_name, scientific_name, plant_type
        FROM plant
        WHERE (%s = '')
           OR (LOWER(common_name) LIKE %s)
           OR (LOWER(COALESCE(scientific_name, '')) LIKE %s)
        ORDER BY common_name
        LIMIT %s;
    """

    async with conn.cursor() as cur:
        await cur.execute(sql, (q, like, like, limit))
        rows = await cur.fetchall()

    return [
        PlantOut(
            plant_id=row[0],
            common_name=row[1],
            scientific_name=row[2],
            plant_type=row[3],
        )
        for row in rows
    ]

@app.get ("/symptoms",response_model=list[SymptomOut])
async def get_symptoms(conn = Depends(get_db_connection)):
    async with conn.cursor() as cur:

        await cur.execute(
            """
            SELECT symptom_id,description,location,appearance,color
            FROM symptom
            ORDER by color
            """
        )
        rows = await cur.fetchall()

        return [
            SymptomOut(
                symptom_id=row[0],
                description=row[1],
                location=row[2],
                appearance=row[3],
                color=row[4],
            )
            for row in rows
        ]

@app.get ("/pestordisease",response_model=list[PoDOut])
async def get_pestOrDisease(conn = Depends(get_db_connection)):
    async with conn.cursor() as cur:

        await cur.execute(
            """
            SELECT pest_disease_id,name,scientific_name,type,description,image_url
            FROM pestordisease
            ORDER by name
            """
        )
        rows = await cur.fetchall()

        return [
            PoDOut(
                pest_disease_id=row[0],
                name=row[1],
                scientific_name=row[2],
                type=row[3],
                description=row[4],
                image_url=row[5],
            )
            for row in rows
        ]

@app.get ("/measure",response_model=list[MeasureOut])
async def get_measure(conn = Depends(get_db_connection)):
    async with conn.cursor() as cur:

        await cur.execute(
            """
            SELECT measure_id,title,category,details
            FROM measure
            ORDER by category
            """
        )
        rows = await cur.fetchall()

        return [
            MeasureOut(
                measure_id=row[0],
                title=row[1],
                category=row[2],
                details=row[3],
            )
            for row in rows
        ]

class SymptomMetaOut(BaseModel):
    locations: list[str]
    appearances: list[str]
    colors: list[str]


@app.get("/symptoms/meta", response_model=SymptomMetaOut)
async def get_symptom_meta(conn=Depends(get_db_connection)):
    async with conn.cursor() as cur:
        await cur.execute(
            "SELECT DISTINCT location FROM symptom WHERE location IS NOT NULL ORDER BY location;"
        )
        locations = [r[0] for r in await cur.fetchall()]

        await cur.execute(
            "SELECT DISTINCT appearance FROM symptom WHERE appearance IS NOT NULL ORDER BY appearance;"
        )
        appearances = [r[0] for r in await cur.fetchall()]

        await cur.execute(
            "SELECT DISTINCT color FROM symptom WHERE color IS NOT NULL ORDER BY color;"
        )
        colors = [r[0] for r in await cur.fetchall()]

    return SymptomMetaOut(
        locations=locations,
        appearances=appearances,
        colors=colors,
    )


class PoDTypeOut(BaseModel):
    types: list[str]


@app.get("/pestordisease/meta", response_model=PoDTypeOut)
async def get_pod_meta(conn=Depends(get_db_connection)):
    async with conn.cursor() as cur:
        await cur.execute(
            "SELECT DISTINCT type FROM pestordisease WHERE type IS NOT NULL ORDER BY type;"
        )
        types_ = [r[0] for r in await cur.fetchall()]

    return PoDTypeOut(types=types_)

class DiagnoseIn (BaseModel):
    plantId: int | None = None
    symptomsText: str =""
    location : str | None = None
    appearance: str | None = None
    color: str | None = None
    issueType: str | None = None
    limit: int = 5

class DiagnoseMatchOut(BaseModel):
    pest_disease_id: int
    name: str
    scientific_name: str | None = None
    type: str
    description: str | None = None
    image_url: str | None = None

class DiagnoseOut (BaseModel):
    matches: list[DiagnoseMatchOut]


@app.post("/diagnose", response_model=DiagnoseOut)
async def diagnose(payload: DiagnoseIn, conn=Depends(get_db_connection)):
    q = (payload.symptomsText or "").strip().lower()
    like = f"%{q}%"

    async with conn.cursor() as cur:
        if payload.issueType:
            await cur.execute(
                """
                SELECT pest_disease_id, name, scientific_name, type, description, image_url
                FROM pestordisease
                WHERE LOWER(type) = LOWER(%s)
                  AND (%s = '' OR LOWER(COALESCE(name,'')) LIKE %s OR LOWER(COALESCE(scientific_name,'')) LIKE %s OR LOWER(COALESCE(description,'')) LIKE %s)
                ORDER BY name
                LIMIT %s;
                """,
                (payload.issueType, q, like, like, like, payload.limit),
            )
        else:
            await cur.execute(
                """
                SELECT pest_disease_id, name, scientific_name, type, description, image_url
                FROM pestordisease
                WHERE (%s = '' OR LOWER(COALESCE(name,'')) LIKE %s OR LOWER(COALESCE(scientific_name,'')) LIKE %s OR LOWER(COALESCE(description,'')) LIKE %s)
                ORDER BY name
                LIMIT %s;
                """,
                (q, like, like, like, payload.limit),
            )

        rows = await cur.fetchall()

    return DiagnoseOut(
        matches=[
            DiagnoseMatchOut(
                pest_disease_id=r[0],
                name=r[1],
                scientific_name=r[2],
                type=r[3],
                description=r[4],
                image_url=r[5],
            )
            for r in rows
        ]
    )







