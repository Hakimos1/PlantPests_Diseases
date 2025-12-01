# etl/load_combined_pods.py

import csv
from pathlib import Path
import psycopg
from dotenv import load_dotenv
import os
from typing import Optional

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_PATH = BASE_DIR / "data" / "combinedmaster.csv"

load_dotenv()


def get_connection():
    conn = psycopg.connect(
        dbname=os.getenv("POSTGRES_DB"),
        user=os.getenv("POSTGRES_USER"),
        password=os.getenv("POSTGRES_PASSWORD"),
        host=os.getenv("POSTGRES_HOST", "localhost"),
        port=int(os.getenv("POSTGRES_PORT", "5432")),
    )
    return conn


def find_plant_id(
    cur,
    common_name: Optional[str],
    scientific_name: Optional[str],
) -> Optional[int]:

    if scientific_name:
        cur.execute(
            """
            SELECT plant_id
            FROM Plant
            WHERE scientific_name = %s
            LIMIT 1
            """,
            (scientific_name,),
        )
        row = cur.fetchone()
        if row:
            return row[0]

    # fallback
    if common_name:
        cur.execute(
            """
            SELECT plant_id
            FROM Plant
            WHERE common_name = %s
            LIMIT 1
            """,
            (common_name,),
        )
        row = cur.fetchone()
        if row:
            return row[0]

    return None


def find_or_create_pod(
    cur,
    name: str,
    scientific_name: Optional[str],
    pod_type: str,
    description: Optional[str],
) -> int:
    pod_type = pod_type.lower()

    if scientific_name:
        cur.execute(
            """
            SELECT pest_disease_id
            FROM PestOrDisease
            WHERE type = %s AND scientific_name = %s
            LIMIT 1
            """,
            (pod_type, scientific_name),
        )
        row = cur.fetchone()
        if row:
            return row[0]

    cur.execute(
        """
        SELECT pest_disease_id
        FROM PestOrDisease
        WHERE type = %s AND name = %s
        LIMIT 1
        """,
        (pod_type, name),
    )
    row = cur.fetchone()
    if row:
        return row[0]

    cur.execute(
        """
        INSERT INTO PestOrDisease (name, scientific_name, type, description, image_url)
        VALUES (%s, %s, %s, %s, NULL)
        RETURNING pest_disease_id
        """,
        (name, scientific_name, pod_type, description),
    )

    #not sure if final
    new_id = cur.fetchone()[0]
    return new_id


def load_pods():
    if not DATA_PATH.exists():
        raise FileNotFoundError(f"CSV not found at {DATA_PATH}")

    conn = get_connection()
    inserted_pods = 0
    reused_pods = 0
    created_links = 0
    skipped_rows = 0

    with conn, conn.cursor() as cur, DATA_PATH.open(
        newline="", encoding="utf-8"
    ) as f:
        reader = csv.DictReader(f)

        for row in reader:
            plant_common = (row.get("plantCommonName") or "").strip() or None
            plant_scientific = (row.get("plantScientificName") or "").strip() or None

            pod_label = (row.get("podLabel") or "").strip()
            pod_scientific = (row.get("podScientificName") or "").strip() or None
            pod_desc = (row.get("podDescription") or "").strip() or None
            pod_type = (row.get("podType") or "").strip().lower()

            if not pod_label or not pod_type:
                skipped_rows += 1
                continue

            if pod_type not in ("pest", "disease"):
               # print(f" Unknown podType '{pod_type}' in row, skipping.")
                skipped_rows += 1
                continue

            plant_id = find_plant_id(cur, plant_common, plant_scientific)
            if plant_id is None:
           #     print(
           #         f" Plant not found in DB for row: "
          #          f"plantCommonName={plant_common!r}, "
           #         f"plantScientificName={plant_scientific!r}"
            #    )
                skipped_rows += 1
                continue

            cur.execute("SELECT COUNT(*) FROM PestOrDisease")
            before_count = cur.fetchone()[0]

            pod_id = find_or_create_pod(
                cur,
                name=pod_label,
                scientific_name=pod_scientific,
                pod_type=pod_type,
                description=pod_desc,
            )

            cur.execute("SELECT COUNT(*) FROM PestOrDisease")
            after_count = cur.fetchone()[0]

            if after_count > before_count:
                inserted_pods += 1
            else:
                reused_pods += 1

            cur.execute(
                """
                INSERT INTO PestHostJunction (plant_id, pest_disease_id)
                VALUES (%s, %s)
                ON CONFLICT (plant_id, pest_disease_id) DO NOTHING
                """,
                (plant_id, pod_id),
            )

            if cur.rowcount > 0:
                created_links += 1

        conn.commit()

#terminal inspec
 #   print(f"Inserted new PestOrDisease rows: {inserted_pods}")
 #   print(f"Reused existing PestOrDisease rows: {reused_pods}")
 #   print(f"Created PestHostJunction links: {created_links}")
 #   print(f"Skipped rows: {skipped_rows}")


if __name__ == "__main__":
    load_pods()