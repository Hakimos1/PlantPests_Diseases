from fastapi import APIRouter, Depends
from backend.database import get_db_connection
from backend.models.schemas import MeasureOut

router = APIRouter(tags=["Measure"])


@router.get("/measure", response_model=list[MeasureOut])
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