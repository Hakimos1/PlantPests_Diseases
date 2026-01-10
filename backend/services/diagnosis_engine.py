import re
from psycopg import AsyncConnection
from backend.models.schemas import DiagnoseIn, DiagnoseOut, DiagnoseMatchOut, MeasureOut, ScoreBreakdown

TOKEN_RE = re.compile(r"[a-z0-9]+")


def _tokens(s: str) -> set[str]:
    t = set(TOKEN_RE.findall((s or "").lower()))
    return {x for x in t if len(x) >= 3}


async def run_diagnose(payload: DiagnoseIn, conn: AsyncConnection) -> DiagnoseOut:
    q = (payload.symptomsText or "").strip().lower()
    q_tokens = _tokens(q)

    limit = payload.limit or 5

    # Optimized weights
    W_TEXT = 0.55
    W_LOC = 0.15
    W_APP = 0.10
    W_COLOR = 0.14
    W_TYPE = 0.06
    W_COMBO_BONUS = 0.05  # Bonus when location + color both match

    patterns = [f"%{t}%" for t in q_tokens]
    if not patterns:
        patterns = ["%"]

    candidate_limit = max(400, limit * 80)

    params = {
        "q": q,
        "patterns": patterns,
        "plant_id": payload.plantId,
        "issue_type": payload.issueType,
        "location": payload.location,
        "appearance": payload.appearance,
        "color": payload.color,
        "cand_limit": candidate_limit,
    }

    sql = """
    WITH symptom_candidates AS (
        SELECT s.symptom_id,
               s.description,
               s.location,
               s.appearance,
               s.color
        FROM symptom s
        WHERE
            (%(q)s = '' OR LOWER(s.description) ILIKE ANY(%(patterns)s::text[]))
            AND (%(location)s::text IS NULL OR LOWER(COALESCE(s.location,'')) = LOWER(%(location)s::text))
            AND (%(appearance)s::text IS NULL OR LOWER(COALESCE(s.appearance,'')) = LOWER(%(appearance)s::text))
            AND (%(color)s::text IS NULL OR LOWER(COALESCE(s.color,'')) = LOWER(%(color)s::text))
        LIMIT %(cand_limit)s
    ),
    pod_candidates AS (
        SELECT DISTINCT p.pest_disease_id, p.name, p.scientific_name, p.type, p.description, p.image_url
        FROM pestordisease p
        JOIN podsymptomjunction psj ON psj.pest_disease_id = p.pest_disease_id
        JOIN symptom_candidates sc ON sc.symptom_id = psj.symptom_id
        WHERE
            (%(issue_type)s::text IS NULL OR LOWER(p.type) = LOWER(%(issue_type)s::text))
            AND (
                %(plant_id)s::int IS NULL OR EXISTS (
                    SELECT 1
                    FROM pesthostjunction phj
                    WHERE phj.pest_disease_id = p.pest_disease_id
                      AND phj.plant_id = %(plant_id)s::int
                )
            )
        LIMIT %(cand_limit)s
    ),
    pod_symptoms AS (
        SELECT p.pest_disease_id,
               COUNT(*)::int AS total_symptoms,

               COUNT(*) FILTER (
                   WHERE (%(q)s = '' OR LOWER(s.description) ILIKE ANY(%(patterns)s::text[]))
               )::int AS text_hits,

               -- EXACT match: if user pasted a symptom description exactly
               COUNT(*) FILTER (
                   WHERE (%(q)s <> '' AND LOWER(TRIM(s.description)) = LOWER(TRIM(%(q)s)))
               )::int AS exact_hits,

               COUNT(*) FILTER (
                   WHERE (%(location)s::text IS NULL OR LOWER(COALESCE(s.location,'')) = LOWER(%(location)s::text))
               )::int AS loc_hits,
               COUNT(*) FILTER (
                   WHERE (%(appearance)s::text IS NULL OR LOWER(COALESCE(s.appearance,'')) = LOWER(%(appearance)s::text))
               )::int AS app_hits,
               COUNT(*) FILTER (
                   WHERE (%(color)s::text IS NULL OR LOWER(COALESCE(s.color,'')) = LOWER(%(color)s::text))
               )::int AS color_hits
        FROM pod_candidates p
        JOIN podsymptomjunction psj ON psj.pest_disease_id = p.pest_disease_id
        JOIN symptom s ON s.symptom_id = psj.symptom_id
        GROUP BY p.pest_disease_id
    ),

    -- explanation snippets (matched symptom descriptions)
    pod_why AS (
        SELECT
            p.pest_disease_id,
            COALESCE(
                ARRAY(
                    SELECT s2.description
                    FROM podsymptomjunction psj2
                    JOIN symptom s2 ON s2.symptom_id = psj2.symptom_id
                    WHERE psj2.pest_disease_id = p.pest_disease_id
                      AND (
                           (%(q)s <> '' AND LOWER(TRIM(s2.description)) = LOWER(TRIM(%(q)s)))
                        OR (%(q)s <> '' AND LOWER(s2.description) ILIKE ANY(%(patterns)s::text[]))
                        OR (%(location)s::text IS NOT NULL AND LOWER(COALESCE(s2.location,'')) = LOWER(%(location)s::text))
                        OR (%(appearance)s::text IS NOT NULL AND LOWER(COALESCE(s2.appearance,'')) = LOWER(%(appearance)s::text))
                        OR (%(color)s::text IS NOT NULL AND LOWER(COALESCE(s2.color,'')) = LOWER(%(color)s::text))
                      )
                    ORDER BY
                      CASE WHEN (%(q)s <> '' AND LOWER(TRIM(s2.description)) = LOWER(TRIM(%(q)s))) THEN 0 ELSE 1 END,
                      CASE WHEN (%(q)s <> '' AND LOWER(s2.description) ILIKE ANY(%(patterns)s::text[])) THEN 0 ELSE 1 END,
                      LENGTH(COALESCE(s2.description,'')) DESC
                    LIMIT 5
                ),
                ARRAY[]::text[]
            ) AS why_symptoms
        FROM pod_candidates p
    ),

    -- ALL symptoms linked to this disease (for description)
    pod_all_symptoms AS (
        SELECT
            p.pest_disease_id,
            COALESCE(
                ARRAY(
                    SELECT DISTINCT s2.description
                    FROM podsymptomjunction psj2
                    JOIN symptom s2 ON s2.symptom_id = psj2.symptom_id
                    WHERE psj2.pest_disease_id = p.pest_disease_id
                    ORDER BY s2.description
                    LIMIT 10
                ),
                ARRAY[]::text[]
            ) AS all_symptoms
        FROM pod_candidates p
    )

    SELECT
        p.pest_disease_id, p.name, p.scientific_name, p.type, p.description, p.image_url,
        COALESCE(ps.total_symptoms, 0),
        COALESCE(ps.text_hits, 0),
        COALESCE(ps.exact_hits, 0),
        COALESCE(ps.loc_hits, 0),
        COALESCE(ps.app_hits, 0),
        COALESCE(ps.color_hits, 0),
        COALESCE(pw.why_symptoms, ARRAY[]::text[]),
        COALESCE(pas.all_symptoms, ARRAY[]::text[])
    FROM pod_candidates p
    LEFT JOIN pod_symptoms ps ON ps.pest_disease_id = p.pest_disease_id
    LEFT JOIN pod_why pw ON pw.pest_disease_id = p.pest_disease_id
    LEFT JOIN pod_all_symptoms pas ON pas.pest_disease_id = p.pest_disease_id
    ;
    """

    async with conn.cursor() as cur:
        await cur.execute(sql, params)
        rows = await cur.fetchall()

    scored: list[DiagnoseMatchOut] = []

    for r in rows:
        (
            pest_disease_id,
            name,
            scientific_name,
            typ,
            description,
            image_url,
            total_symptoms,
            text_hits,
            exact_hits,
            loc_hits,
            app_hits,
            color_hits,
            why_symptoms,
            all_symptoms,
        ) = r

        if not q_tokens:
            s_text = 0.0
        else:
            s_text = text_hits / max(1, total_symptoms)

        s_loc = 0.0 if payload.location is None else (loc_hits / max(1, total_symptoms))
        s_app = 0.0 if payload.appearance is None else (app_hits / max(1, total_symptoms))
        s_color = 0.0 if payload.color is None else (color_hits / max(1, total_symptoms))

        s_type = 0.0
        if payload.issueType:
            s_type = 1.0 if (typ and typ.lower() == payload.issueType.lower()) else 0.0

        score = (
            W_TEXT * s_text
            + W_LOC * s_loc
            + W_APP * s_app
            + W_COLOR * s_color
            + W_TYPE * s_type
        )

        # Combo bonus: reward matching multiple attributes together
        if s_loc > 0 and s_color > 0:
            score += W_COMBO_BONUS * min(s_loc, s_color)

        # Exact match override
        if exact_hits > 0:
            score = 1.0

        # No input = 0% confidence
        if not q_tokens and not (payload.location or payload.appearance or payload.color or payload.issueType or payload.plantId):
            score = 0.0

        # Calculate combo bonus separately for display
        combo = 0.0
        if s_loc > 0 and s_color > 0:
            combo = W_COMBO_BONUS * min(s_loc, s_color)

        scored.append(
            DiagnoseMatchOut(
                pest_disease_id=pest_disease_id,
                name=name,
                scientific_name=scientific_name,
                type=typ,
                description=description,
                image_url=image_url,
                likelyhood=min(1.0, max(0.0, score)),
                why_symptoms=list(why_symptoms or []),
                all_symptoms=list(all_symptoms or []),
                measures=[],
                score_breakdown=ScoreBreakdown(
                    text_match=round(s_text * W_TEXT, 3),
                    location_match=round(s_loc * W_LOC, 3),
                    color_match=round(s_color * W_COLOR, 3),
                    appearance_match=round(s_app * W_APP, 3),
                    type_match=round(s_type * W_TYPE, 3),
                    combo_bonus=round(combo, 3),
                    user_text=payload.symptomsText.strip() if payload.symptomsText else None,
                    user_location=payload.location,
                    user_color=payload.color,
                    user_type=payload.issueType,
                ),
            )
        )

    scored.sort(key=lambda m: (-m.likelyhood, (m.name or "").lower()))
    top = scored[:limit]

    top_ids = [m.pest_disease_id for m in top]
    measures_by_pod: dict[int, list[MeasureOut]] = {pid: [] for pid in top_ids}

    if top_ids:
        async with conn.cursor() as cur:
            await cur.execute(
                """
                SELECT
                  pmj.pest_disease_id,
                  m.measure_id,
                  m.title,
                  m.category,
                  m.details
                FROM podmeasurejunction pmj
                JOIN measure m ON m.measure_id = pmj.measure_id
                WHERE pmj.pest_disease_id = ANY(%s)
                ORDER BY pmj.pest_disease_id, m.category NULLS LAST, m.title;
                """,
                (top_ids,),
            )
            mrows = await cur.fetchall()

        for pod_id, measure_id, title, category, details in mrows:
            measures_by_pod[pod_id].append(
                MeasureOut(
                    measure_id=measure_id,
                    title=title,
                    category=category,
                    details=details,
                )
            )

    for m in top:
        m.measures = measures_by_pod.get(m.pest_disease_id, [])

    return DiagnoseOut(matches=top)