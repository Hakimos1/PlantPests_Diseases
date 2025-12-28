from fastapi import APIRouter, Depends
from backend.database import get_db_connection
from backend.models.schemas import PoDOut, PoDTypeOut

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