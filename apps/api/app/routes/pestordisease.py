from fastapi import APIRouter, Query

from app.database import DbConn
from app.models.schemas import PoDFilterMetaOut, PoDOut, PoDTypeOut

router = APIRouter(tags=["PestOrDisease"])


@router.get("/pestordisease", response_model=list[PoDOut])
async def get_pestOrDisease(
    conn: DbConn,
    plant_id: int | None = Query(None, description="only pests/diseases of this plant"),
    type: str | None = Query(None, pattern="^(pest|disease)$"),
):
    params = {"plant_id": plant_id, "type": type}
    async with conn.cursor() as cur:
        await cur.execute(
            """
            SELECT p.pest_disease_id, p.name, p.scientific_name, p.type, p.description,
                   p.image_url, p.name_de, p.organism_group, p.eppo_code, p.eppo_url,
                   p.source, phj.host_class
            FROM pestordisease p
            LEFT JOIN pesthostjunction phj
                   ON phj.pest_disease_id = p.pest_disease_id
                  AND phj.plant_id = %(plant_id)s
            WHERE (%(plant_id)s::int IS NULL OR phj.plant_id IS NOT NULL)
              AND (%(type)s::text IS NULL OR p.type = %(type)s)
            ORDER BY (phj.host_class = 'Major host') DESC NULLS LAST, p.name
            """,
            params,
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
            name_de=row[6],
            organism_group=row[7],
            eppo_code=row[8],
            eppo_url=row[9],
            source=row[10],
            host_class=row[11],
        )
        for row in rows
    ]


@router.get("/pestordisease/meta", response_model=PoDTypeOut)
async def get_pod_meta(conn: DbConn):
    async with conn.cursor() as cur:
        await cur.execute(
            "SELECT DISTINCT type FROM pestordisease WHERE type IS NOT NULL ORDER BY type;"
        )
        types_ = [r[0] for r in await cur.fetchall()]

    return PoDTypeOut(types=types_)


@router.get("/pestordisease/filter-meta", response_model=PoDFilterMetaOut)
async def get_pod_filter_meta(conn: DbConn):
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
    conn: DbConn,
    plant_id: int | None = Query(None),
    location: str | None = Query(None),
    color: str | None = Query(None),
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