from fastapi import APIRouter, Depends
from backend.database import get_db_connection
from backend.models.schemas import PoDOut, PoDTypeOut, PoDFilterMetaOut

router = APIRouter(tags=["PestOrDisease"])


@router.get("/pestordisease", response_model=list[PoDOut])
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


@router.get("/pestordisease/meta", response_model=PoDTypeOut)
async def get_pod_meta(conn=Depends(get_db_connection)):
    async with conn.cursor() as cur:
        await cur.execute(
            "SELECT DISTINCT type FROM pestordisease WHERE type IS NOT NULL ORDER BY type;"
        )
        types_ = [r[0] for r in await cur.fetchall()]

    return PoDTypeOut(types=types_)


@router.get("/pestordisease/filter-meta", response_model=PoDFilterMetaOut)
async def get_pod_filter_meta(conn=Depends(get_db_connection)):
    async with conn.cursor() as cur:
        await cur.execute(
            "SELECT DISTINCT type FROM pestordisease WHERE type IS NOT NULL ORDER BY type;"
        )
        types_ = [r[0] for r in await cur.fetchall()]

        await cur.execute(
            """
            SELECT DISTINCT s.location
            FROM symptom s
            JOIN podsymptomjunction psj ON psj.symptom_id = s.symptom_id
            WHERE s.location IS NOT NULL
            ORDER BY s.location;
            """
        )
        locations = [r[0] for r in await cur.fetchall()]

        await cur.execute(
            """
            SELECT DISTINCT s.color
            FROM symptom s
            JOIN podsymptomjunction psj ON psj.symptom_id = s.symptom_id
            WHERE s.color IS NOT NULL
            ORDER BY s.color;
            """
        )
        colors = [r[0] for r in await cur.fetchall()]

    return PoDFilterMetaOut(types=types_, locations=locations, colors=colors)