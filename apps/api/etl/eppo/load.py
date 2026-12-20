"""Step 3 of the EPPO ETL: load data/eppo/*.csv into the database.

Runs in one transaction and is safe to repeat:
- plants from data/eppo_plant_codes.csv are added or updated (EPPO code, type,
  image URL if the photo is in the Supabase Storage bucket plant-images, credit
  from data/plant_images.csv)
- pests/diseases are matched by EPPO code, else an old (legacy) row with the same
  scientific name is taken over, else a new row is inserted
- host links are upserted with EPPO's host class; EPPO links that are no longer in
  the CSV are removed
- legacy rows that EPPO does not know and that have no symptoms or measures are
  removed (the old Wikidata rows, all wrongly typed "pest")
"""

from __future__ import annotations

import csv
import json
import os
from pathlib import Path

from app.clients import storage
from etl.db import DATA_DIR, get_connection
from etl.eppo.extract import LEGACY_CODES_CSV, PLANT_CODES_CSV
from etl.eppo.transform import HOST_LINKS_CSV, META_JSON, PESTS_CSV

# Credit for plant photos that are not our own: image,author,license,source_url
PLANT_IMAGES_CSV = DATA_DIR / "plant_images.csv"

CREATE_STAGING = """
create temp table stage_plant (
    common_name varchar, scientific_name varchar, eppo_code varchar, plant_type varchar,
    image varchar
) on commit drop;
create temp table stage_plant_image (
    image varchar, author varchar, license varchar, source_url varchar
) on commit drop;
create temp table stage_pest (
    eppo_code varchar, name varchar, name_de varchar, scientific_name varchar,
    type varchar, organism_group varchar
) on commit drop;
create temp table stage_legacy (scientific_name varchar, eppo_code varchar) on commit drop;
create temp table stage_link (
    plant_eppo_code varchar, pest_eppo_code varchar, host_class varchar
) on commit drop;
"""

# Runs after the staging tables are filled. Same SQL for every run.
MERGE_STEPS: list[tuple[str, str]] = [
    (
        "update plants",
        """
        update plant p set eppo_code = s.eppo_code,
                           scientific_name = s.scientific_name,
                           plant_type = s.plant_type
        from stage_plant s
        where p.common_name = s.common_name
          and (p.eppo_code, p.scientific_name, p.plant_type)
              is distinct from (s.eppo_code, s.scientific_name, s.plant_type)
        """,
    ),
    (
        "insert new plants",
        """
        insert into plant (common_name, scientific_name, plant_type, eppo_code)
        select s.common_name, s.scientific_name, s.plant_type, s.eppo_code
        from stage_plant s
        where not exists (select 1 from plant p where p.common_name = s.common_name)
        """,
    ),
    (
        "plant images (only photos that are uploaded to Storage)",
        """
        update plant p set image_url = %(plant_image_base)s || s.image,
                           image_author = i.author,
                           image_license = i.license,
                           image_source_url = i.source_url
        from stage_plant s
        join storage.objects o on o.bucket_id = %(plant_bucket)s and o.name = s.image
        left join stage_plant_image i on i.image = s.image
        where p.common_name = s.common_name
          and (p.image_url, p.image_author, p.image_license, p.image_source_url)
              is distinct from (%(plant_image_base)s || s.image, i.author, i.license, i.source_url)
        """,
    ),
    (
        "take over legacy rows listed in eppo_legacy_codes.csv",
        """
        update pestordisease p set eppo_code = l.eppo_code
        from stage_legacy l
        where p.eppo_code is null
          and lower(p.scientific_name) = lower(l.scientific_name)
          and not exists (select 1 from pestordisease x where x.eppo_code = l.eppo_code)
        """,
    ),
    (
        "take over legacy rows with the same scientific name",
        """
        update pestordisease p set eppo_code = s.eppo_code
        from stage_pest s
        where p.eppo_code is null
          and lower(p.scientific_name) = lower(s.scientific_name)
          and not exists (select 1 from pestordisease x where x.eppo_code = s.eppo_code)
        """,
    ),
    (
        "update pests/diseases",
        """
        update pestordisease p set
            name = s.name,
            name_de = nullif(s.name_de, ''),
            scientific_name = s.scientific_name,
            type = s.type,
            organism_group = s.organism_group,
            source = 'eppo'
        from stage_pest s
        where p.eppo_code = s.eppo_code
        """,
    ),
    (
        "insert new pests/diseases",
        """
        insert into pestordisease
            (eppo_code, name, name_de, scientific_name, type, organism_group, source)
        select s.eppo_code, s.name, nullif(s.name_de, ''), s.scientific_name,
               s.type, s.organism_group, 'eppo'
        from stage_pest s
        where not exists (select 1 from pestordisease p where p.eppo_code = s.eppo_code)
        """,
    ),
    (
        "upsert host links",
        """
        insert into pesthostjunction (plant_id, pest_disease_id, host_class, source)
        select pl.plant_id, pod.pest_disease_id, s.host_class, 'eppo'
        from stage_link s
        join plant pl on pl.eppo_code = s.plant_eppo_code
        join pestordisease pod on pod.eppo_code = s.pest_eppo_code
        on conflict (plant_id, pest_disease_id)
        do update set host_class = excluded.host_class, source = 'eppo'
        """,
    ),
    (
        "remove EPPO host links that are gone",
        """
        delete from pesthostjunction j
        where j.source = 'eppo'
          and not exists (
              select 1 from stage_link s
              join plant pl on pl.eppo_code = s.plant_eppo_code
              join pestordisease pod on pod.eppo_code = s.pest_eppo_code
              where pl.plant_id = j.plant_id and pod.pest_disease_id = j.pest_disease_id)
        """,
    ),
    (
        "remove legacy rows without EPPO code, symptoms or measures",
        """
        delete from pestordisease p
        where p.eppo_code is null
          and not exists (select 1 from podsymptomjunction s where s.pest_disease_id = p.pest_disease_id)
          and not exists (select 1 from podmeasurejunction m where m.pest_disease_id = p.pest_disease_id)
        """,
    ),
    (
        "download date for the attribution",
        """
        update data_source set last_downloaded_at = %(downloaded_at)s where source_id = 'eppo'
        """,
    ),
]


def read_csv(path: Path) -> list[dict[str, str]]:
    with path.open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def load() -> None:
    plants = read_csv(PLANT_CODES_CSV)  # a photo not in Storage yet -> the app shows a placeholder
    credits = read_csv(PLANT_IMAGES_CSV) if PLANT_IMAGES_CSV.exists() else []
    pests = read_csv(PESTS_CSV)
    links = read_csv(HOST_LINKS_CSV)
    legacy = read_csv(LEGACY_CODES_CSV)
    meta = json.loads(META_JSON.read_text(encoding="utf-8"))
    supabase_url = os.getenv("SUPABASE_URL")
    if not supabase_url:
        raise RuntimeError("SUPABASE_URL is not set (see apps/api/.env.example)")
    meta["plant_bucket"] = storage.PLANT_BUCKET
    meta["plant_image_base"] = storage.public_url(supabase_url, storage.PLANT_BUCKET, "")

    with get_connection() as conn, conn.cursor() as cur:
        cur.execute(CREATE_STAGING)
        _copy(cur, "stage_plant", list(plants[0].keys()), plants)
        _copy(cur, "stage_plant_image", ["image", "author", "license", "source_url"], credits)
        _copy(cur, "stage_pest", list(pests[0].keys()), pests)
        _copy(cur, "stage_legacy", ["scientific_name", "eppo_code"], legacy)
        _copy(cur, "stage_link", list(links[0].keys()), links)

        for label, sql in MERGE_STEPS:
            cur.execute(sql, meta)
            print(f"   {label}: {cur.rowcount}")
        # leaving the with-block commits; any error above rolls everything back


def _copy(cur, table: str, columns: list[str], rows: list[dict[str, str]]) -> None:
    with cur.copy(f"copy {table} ({', '.join(columns)}) from stdin") as copy:
        for row in rows:
            copy.write_row([row[c] for c in columns])
