from fastapi import APIRouter, Depends, Query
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


@router.get("/pestordisease/filter-meta/cascading", response_model=PoDFilterMetaOut)
async def get_cascading_filter_meta(
    plant_id: int | None = Query(None),
    location: str | None = Query(None),
    color: str | None = Query(None),
    conn=Depends(get_db_connection)
):
    params = {"plant_id": plant_id, "location": location, "color": color}

    async with conn.cursor() as cur:
        # Types: filter by plant if provided
        if plant_id:
            await cur.execute(
                """
                SELECT DISTINCT p.type
                FROM pestordisease p
                JOIN pesthostjunction phj ON phj.pest_disease_id = p.pest_disease_id
                WHERE phj.plant_id = %(plant_id)s AND p.type IS NOT NULL
                ORDER BY p.type;
                """,
                params
            )
        else:
            await cur.execute(
                "SELECT DISTINCT type FROM pestordisease WHERE type IS NOT NULL ORDER BY type;"
            )
        types_ = [r[0] for r in await cur.fetchall()]

        # Build base query for locations with optional plant filter
        loc_sql = """
            SELECT DISTINCT s.location
            FROM symptom s
            JOIN podsymptomjunction psj ON psj.symptom_id = s.symptom_id
            {plant_join}
            WHERE s.location IS NOT NULL
            {plant_filter}
            {color_filter}
            ORDER BY s.location;
        """
        plant_join = "JOIN pesthostjunction phj ON phj.pest_disease_id = psj.pest_disease_id" if plant_id else ""
        plant_filter = "AND phj.plant_id = %(plant_id)s" if plant_id else ""
        color_filter = "AND LOWER(s.color) = LOWER(%(color)s)" if color else ""

        await cur.execute(
            loc_sql.format(plant_join=plant_join, plant_filter=plant_filter, color_filter=color_filter),
            params
        )
        locations = [r[0] for r in await cur.fetchall()]

        # Build base query for colors with optional plant filter
        color_sql = """
            SELECT DISTINCT s.color
            FROM symptom s
            JOIN podsymptomjunction psj ON psj.symptom_id = s.symptom_id
            {plant_join}
            WHERE s.color IS NOT NULL
            {plant_filter}
            {location_filter}
            ORDER BY s.color;
        """
        location_filter = "AND LOWER(s.location) = LOWER(%(location)s)" if location else ""

        await cur.execute(
            color_sql.format(plant_join=plant_join, plant_filter=plant_filter, location_filter=location_filter),
            params
        )
        colors = [r[0] for r in await cur.fetchall()]

    return PoDFilterMetaOut(types=types_, locations=locations, colors=colors)