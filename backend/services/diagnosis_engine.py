import re
from psycopg import AsyncConnection
from backend.models.schemas import DiagnoseIn, DiagnoseOut, DiagnoseMatchOut, MeasureOut, ScoreBreakdown

TOKEN_RE = re.compile(r"[a-z0-9]+")

# Synonym mapping for improved text matching
SYNONYMS = {
    "wilting": ["drooping", "limp", "sagging", "withering"],
    "drooping": ["wilting", "limp", "sagging"],
    "spots": ["patches", "marks", "lesions", "blotches"],
    "yellow": ["yellowing", "chlorosis", "pale", "chlorotic"],
    "brown": ["browning", "tan", "rusty", "necrotic"],
    "black": ["blackening", "dark", "necrosis"],
    "white": ["whitish", "powdery", "mold", "mildew"],
    "leaves": ["leaf", "foliage"],
    "curling": ["curled", "twisted", "distorted"],
    "holes": ["perforations", "damage", "eaten"],
    "sticky": ["honeydew", "sap"],
    "insects": ["bugs", "pests", "aphids"],
}

# Stemming: normalize word forms to base form
STEMS = {
    "leaves": "leaf",
    "stems": "stem",
    "roots": "root",
    "flowers": "flower",
    "fruits": "fruit",
    "browning": "brown",
    "yellowing": "yellow",
    "blackening": "black",
    "wilting": "wilt",
    "drooping": "droop",
    "curling": "curl",
    "spotted": "spot",
    "spots": "spot",
    "patches": "patch",
    "rotting": "rot",
    "dying": "die",
    "infected": "infect",
    "damaged": "damage",
}

# Vocabulary for fuzzy matching (Levenshtein)
VOCABULARY = {
    "brown", "yellow", "black", "white", "green", "red", "orange",
    "leaves", "leaf", "stem", "stems", "root", "roots", "flower", "fruit",
    "spots", "spot", "patches", "lesions", "holes", "damage",
    "wilting", "drooping", "curling", "yellowing", "browning",
    "mold", "mildew", "fungus", "rot", "blight", "rust",
    "insects", "pests", "aphids", "bugs", "worms", "larvae",
    "sticky", "powdery", "fuzzy", "slimy",
}


def _levenshtein(s1: str, s2: str) -> int:
    """Calculate Levenshtein edit distance between two strings."""
    if len(s1) < len(s2):
        return _levenshtein(s2, s1)
    if len(s2) == 0:
        return len(s1)
    
    prev_row = range(len(s2) + 1)
    for i, c1 in enumerate(s1):
        curr_row = [i + 1]
        for j, c2 in enumerate(s2):
            insertions = prev_row[j + 1] + 1
            deletions = curr_row[j] + 1
            substitutions = prev_row[j] + (c1 != c2)
            curr_row.append(min(insertions, deletions, substitutions))
        prev_row = curr_row
    return prev_row[-1]


def _tokens(s: str) -> set[str]:
    t = set(TOKEN_RE.findall((s or "").lower()))
    return {x for x in t if len(x) >= 3}


def _fix_typos(tokens: set[str]) -> set[str]:
    """Fix typos using Levenshtein distance against vocabulary."""
    corrected = set()
    for token in tokens:
        if token in VOCABULARY:
            corrected.add(token)
        else:
            # Find closest match in vocabulary (max 2 edits)
            best_match = None
            best_dist = 3  # Threshold: max 2 edits
            for word in VOCABULARY:
                if abs(len(word) - len(token)) < 3:  # Quick length check
                    dist = _levenshtein(token, word)
                    if dist < best_dist:
                        best_dist = dist
                        best_match = word
            corrected.add(best_match if best_match else token)
    return corrected


def _apply_stemming(tokens: set[str]) -> set[str]:
    """Normalize words to their base forms."""
    stemmed = set()
    for t in tokens:
        stemmed.add(STEMS.get(t, t))
        stemmed.add(t)  # Keep original too
    return stemmed


def _expand_with_synonyms(tokens: set[str]) -> set[str]:
    """Expand token set with synonyms for better matching."""
    expanded = set(tokens)
    for token in tokens:
        if token in SYNONYMS:
            expanded.update(SYNONYMS[token])
    return expanded


async def run_diagnose(payload: DiagnoseIn, conn: AsyncConnection) -> DiagnoseOut:
    """
    Keyword-based diagnosis engine with fuzzy matching.
    Features: typo correction, stemming, synonym expansion.
    Architecture supports future AI integration.
    """
    q = (payload.symptomsText or "").strip().lower()
    q_tokens = _tokens(q)
    q_tokens = _fix_typos(q_tokens)
    q_tokens = _apply_stemming(q_tokens)
    q_tokens = _expand_with_synonyms(q_tokens)

    limit = payload.limit or 5

    # Scoring weights
    W_TEXT = 0.55
    W_LOC = 0.15
    W_APP = 0.10
    W_COLOR = 0.14
    W_TYPE = 0.06
    W_COMBO_BONUS = 0.05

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


# =============================================================================
# AI ENHANCEMENT PLACEHOLDER
# =============================================================================
# The architecture below demonstrates how AI can be integrated in the future.
# The current keyword-based engine serves as a reliable baseline.

async def _ai_enhanced_diagnose(payload: DiagnoseIn, conn: AsyncConnection) -> DiagnoseOut:
    """
    Placeholder for future AI-powered diagnosis.
    
    Potential implementations:
    1. LLM API (OpenAI GPT, Anthropic Claude):
       - Send symptom description to API
       - Parse structured response for disease matches
       - Combine with database lookup for treatment info
    
    2. Custom ML Model:
       - Train classifier on symptom-disease pairs
       - Use embeddings for semantic similarity
       - Host via FastAPI endpoint or cloud function
    
    3. Hybrid Approach:
       - Use AI for initial classification
       - Validate against database entries
       - Fall back to keyword matching if AI uncertain
    
    Integration would require:
    - API keys stored in environment variables
    - Rate limiting and caching
    - Error handling for API failures
    - Cost monitoring for API usage
    """
    raise NotImplementedError(
        "AI-enhanced diagnosis not yet implemented. "
        "Current system uses keyword-based matching with synonym expansion."
    )