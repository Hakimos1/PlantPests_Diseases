import re
from psycopg import AsyncConnection
from backend.models.schemas import DiagnoseIn, DiagnoseOut, DiagnoseMatchOut

async def run_diagnose(payload: DiagnoseIn, conn: AsyncConnection) -> DiagnoseOut:
    q = (payload.symptomsText or "").strip().lower()
    like = f"%{q}%"

    async with conn.cursor() as cur:
        if payload.issueType:
            await cur.execute(
                """
                SELECT pest_disease_id, name, scientific_name, type, description, image_url
                FROM pestordisease
                WHERE LOWER(type) = LOWER(%s)
                  AND (
                        %s = ''
                     OR LOWER(COALESCE(name,'')) LIKE %s
                     OR LOWER(COALESCE(scientific_name,'')) LIKE %s
                     OR LOWER(COALESCE(description,'')) LIKE %s
                  )
                ORDER BY
                  CASE WHEN %s = '' THEN random() ELSE 0 END,
                  name
                LIMIT %s;
                """,
                (payload.issueType, q, like, like, like, q, payload.limit),
            )
        else:
            await cur.execute(
                """
                SELECT pest_disease_id, name, scientific_name, type, description, image_url
                FROM pestordisease
                WHERE (
                        %s = ''
                     OR LOWER(COALESCE(name,'')) LIKE %s
                     OR LOWER(COALESCE(scientific_name,'')) LIKE %s
                     OR LOWER(COALESCE(description,'')) LIKE %s
                )
                ORDER BY
                  CASE WHEN %s = '' THEN random() ELSE 0 END,
                  name
                LIMIT %s;
                """,
                (q, like, like, like, q, payload.limit),
            )

        rows = await cur.fetchall()

    # token overlap likelyhood (MVP)
    q_tokens = set(re.findall(r"[a-z0-9]+", q))
    q_tokens = {t for t in q_tokens if len(t) >= 3}

    matches: list[DiagnoseMatchOut] = []
    for r in rows:
        pest_disease_id, name, scientific_name, typ, description, image_url = r

        text = f"{name or ''} {scientific_name or ''} {description or ''}".lower()
        t_tokens = set(re.findall(r"[a-z0-9]+", text))
        t_tokens = {t for t in t_tokens if len(t) >= 3}

        if not q_tokens:
            likelyhood = 0.20
        else:
            overlap = len(q_tokens & t_tokens)
            likelyhood = min(1.0, overlap / max(1, len(q_tokens)))

        matches.append(
            DiagnoseMatchOut(
                pest_disease_id=pest_disease_id,
                name=name,
                scientific_name=scientific_name,
                type=typ,
                description=description,
                image_url=image_url,
                likelyhood=likelyhood,
            )
        )

    return DiagnoseOut(matches=matches)