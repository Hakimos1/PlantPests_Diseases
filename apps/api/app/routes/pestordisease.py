import logging

import httpx
from fastapi import APIRouter, HTTPException, Query

from app.clients import storage, wikimedia
from app.config import get_settings
from app.database import DbConn
from app.models.schemas import (
    PoDFilterMetaOut,
    PoDMediaOut,
    PoDOut,
    PoDSearchOut,
    PoDTypeOut,
)

log = logging.getLogger(__name__)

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


@router.get("/pestordisease/search", response_model=PoDSearchOut)
async def search_pestOrDisease(
    conn: DbConn,
    query: str = Query(
        "", max_length=80, description="name, scientific name, German name or EPPO code"
    ),
    type: str | None = Query(None, pattern="^(pest|disease)$"),
    limit: int = Query(24, ge=1, le=200),
    offset: int = Query(0, ge=0),
):
    """Search pests and diseases by name, with the plants they attack.

    Without a query the ones that attack the most of our plants come first.
    """
    q = query.strip().lower()
    params = {
        "q": q,
        "like": f"%{q}%",
        "prefix": f"{q}%",
        "type": type,
        "limit": limit,
        "offset": offset,
    }
    async with conn.cursor() as cur:
        await cur.execute(
            """
            SELECT p.pest_disease_id, p.name, p.scientific_name, p.type, p.name_de,
                   p.organism_group, p.eppo_code, p.eppo_url,
                   COALESCE(
                       json_agg(
                           json_build_object(
                               'plant_id', pl.plant_id,
                               'common_name', pl.common_name,
                               'plant_type', pl.plant_type,
                               'host_class', phj.host_class
                           )
                           ORDER BY (phj.host_class = 'Major host') DESC NULLS LAST, pl.common_name
                       ) FILTER (WHERE pl.plant_id IS NOT NULL),
                       '[]'
                   ) AS hosts,
                   COUNT(*) OVER () AS total
            FROM pestordisease p
            LEFT JOIN pesthostjunction phj ON phj.pest_disease_id = p.pest_disease_id
            LEFT JOIN plant pl ON pl.plant_id = phj.plant_id
            WHERE (%(q)s = ''
                   OR LOWER(p.name) LIKE %(like)s
                   OR LOWER(COALESCE(p.scientific_name, '')) LIKE %(like)s
                   OR LOWER(COALESCE(p.name_de, '')) LIKE %(like)s
                   OR LOWER(COALESCE(p.eppo_code, '')) = %(q)s)
              AND (%(type)s::text IS NULL OR p.type = %(type)s)
            GROUP BY p.pest_disease_id
            ORDER BY (%(q)s <> '' AND LOWER(p.name) LIKE %(prefix)s) DESC,
                     COUNT(pl.plant_id) DESC,
                     p.name
            LIMIT %(limit)s OFFSET %(offset)s
            """,
            params,
        )
        rows = await cur.fetchall()

    total = rows[0][9] if rows else 0
    return PoDSearchOut(
        total=total,
        items=[
            {
                "pest_disease_id": r[0],
                "name": r[1],
                "scientific_name": r[2],
                "type": r[3],
                "name_de": r[4],
                "organism_group": r[5],
                "eppo_code": r[6],
                "eppo_url": r[7],
                "hosts": r[8],
            }
            for r in rows
        ],
    )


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


MEDIA_COLUMNS = "image_url, image_author, image_license, image_source_url, summary, summary_url"
CONTENT_TYPES = {"jpg": "image/jpeg", "jpeg": "image/jpeg", "png": "image/png", "webp": "image/webp"}


async def copy_to_storage(client: httpx.AsyncClient, image_url: str, eppo_code: str) -> str:
    """Copy a Commons thumbnail into the pod-images bucket, so the app does not depend
    on Wikimedia. Without Storage settings, or if anything fails, keep the Commons URL."""
    settings = get_settings()
    ext = image_url.rsplit(".", 1)[-1].lower()
    if not (settings.SUPABASE_URL and settings.SUPABASE_SERVICE_ROLE_KEY) or ext not in CONTENT_TYPES:
        return image_url
    try:
        img = await client.get(image_url)
        img.raise_for_status()
        return await storage.upload_async(
            client, settings.SUPABASE_URL, settings.SUPABASE_SERVICE_ROLE_KEY,
            storage.POD_BUCKET, f"{eppo_code}.{ext}", img.content, CONTENT_TYPES[ext],
        )
    except httpx.HTTPError as err:
        log.warning("Copying the photo of %s to Storage failed: %s", eppo_code, err)
        return image_url


@router.get("/pestordisease/{pest_disease_id}/media", response_model=PoDMediaOut)
async def get_pod_media(conn: DbConn, pest_disease_id: int):
    """Photo + short summary, loaded on demand.

    The first request asks Wikidata/Commons/Wikipedia (by EPPO code) and stores the
    answer, even an empty one, so every later request is a plain database read.
    """
    async with conn.cursor() as cur:
        await cur.execute(
            f"SELECT eppo_code, media_checked_at, {MEDIA_COLUMNS} "
            "FROM pestordisease WHERE pest_disease_id = %s",
            (pest_disease_id,),
        )
        row = await cur.fetchone()
    await conn.commit()  # don't keep a transaction open during the web lookup
    if row is None:
        raise HTTPException(status_code=404, detail="Pest or disease not found")

    eppo_code, checked_at, *stored = row
    keys = ["image_url", "image_author", "image_license", "image_source_url", "summary", "summary_url"]
    if checked_at is not None or not eppo_code:
        return PoDMediaOut(**dict(zip(keys, stored, strict=True)))

    try:
        async with wikimedia.make_client() as client:
            media = await wikimedia.find_media(client, eppo_code)
            if media.image_url and stored[0] is None:  # only a new photo is copied
                media.image_url = await copy_to_storage(client, media.image_url, eppo_code)
    except (httpx.HTTPError, ValueError) as err:
        # Don't store anything, the next request tries again.
        log.warning("Wikimedia lookup for %s failed: %s", eppo_code, err)
        return PoDMediaOut(**dict(zip(keys, stored, strict=True)))

    async with conn.cursor() as cur:
        # Keep a photo or text that is already there (e.g. from the old data).
        await cur.execute(
            f"""
            UPDATE pestordisease SET
                image_url        = COALESCE(image_url, %(image_url)s),
                image_author     = CASE WHEN image_url IS NULL THEN %(image_author)s ELSE image_author END,
                image_license    = CASE WHEN image_url IS NULL THEN %(image_license)s ELSE image_license END,
                image_source_url = CASE WHEN image_url IS NULL THEN %(image_source_url)s ELSE image_source_url END,
                summary          = COALESCE(summary, %(summary)s),
                summary_url      = COALESCE(summary_url, %(summary_url)s),
                media_checked_at = now()
            WHERE pest_disease_id = %(id)s
            RETURNING {MEDIA_COLUMNS}
            """,
            {**media.__dict__, "id": pest_disease_id},
        )
        saved = await cur.fetchone()
    await conn.commit()
    return PoDMediaOut(**dict(zip(keys, saved, strict=True)))
