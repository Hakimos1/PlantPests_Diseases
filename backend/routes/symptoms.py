from fastapi import APIRouter, Depends
from backend.database import get_db_connection
from backend.models.schemas import SymptomOut, SymptomMetaOut

router = APIRouter(tags=["Symptoms"])


@router.get("/symptoms", response_model=list[SymptomOut])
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


@router.get("/symptoms/meta", response_model=SymptomMetaOut)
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