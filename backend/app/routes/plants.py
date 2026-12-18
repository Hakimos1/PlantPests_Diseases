from fastapi import APIRouter, Depends, Query
from app.database import get_db_connection

router = APIRouter(prefix="/plants", tags=["plants"])

@router.get("")
async def search_plants(
    query: str = Query("", max_length=50),
    limit: int = 10,
    conn=Depends(get_db_connection),
):
    q = query.strip().lower()
    like = f"%{q}%"

    sql = """
        SELECT plant_id, common_name, scientific_name, plant_type
        FROM plant
        WHERE (%s = '')
           OR (LOWER(common_name) LIKE %s)
           OR (LOWER(COALESCE(scientific_name, '')) LIKE %s)
        ORDER BY common_name ASC
        LIMIT %s
    """

    async with conn.cursor() as cur:
        await cur.execute(sql, (q, like, like, limit))
        rows = await cur.fetchall()

    return [
        {
            "plant_id": r[0],
            "common_name": r[1],
            "scientific_name": r[2],
            "plant_type": r[3],
        }
        for r in rows
    ]