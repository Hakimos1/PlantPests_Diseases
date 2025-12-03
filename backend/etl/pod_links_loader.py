# etl/load_pod_links.py

import csv
from pathlib import Path
import psycopg
from dotenv import load_dotenv
import os
from typing import Optional

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_PATH = BASE_DIR / "data" / "combined_measure_symptom_master.csv"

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


def find_pod_id(cur, name: str, scientific_name: Optional[str], pod_type: str) -> Optional[int]:
    pod_type = (pod_type or "").lower()

    if scientific_name:
        cur.execute(
            """
            SELECT pest_disease_id
            FROM PestOrDisease
            WHERE LOWER(type) = %s AND scientific_name = %s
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
        WHERE LOWER(type) = %s AND name = %s
        LIMIT 1
        """,
        (pod_type, name),
    )
    row = cur.fetchone()
    if row:
        return row[0]

    if scientific_name:
        cur.execute(
            """
            SELECT pest_disease_id
            FROM PestOrDisease
            WHERE scientific_name = %s
            LIMIT 1
            """,
            (scientific_name,),
        )
        row = cur.fetchone()
        if row:
            return row[0]

    cur.execute(
        """
        SELECT pest_disease_id
        FROM PestOrDisease
        WHERE name = %s
        LIMIT 1
        """,
        (name,),
    )
    row = cur.fetchone()
    if row:
        return row[0]

    return None


def find_symptom_id(cur, description: str) -> Optional[int]:

    cur.execute(
        """
        SELECT symptom_id
        FROM Symptom
        WHERE description = %s
        LIMIT 1
        """,
        (description,),
    )
    row = cur.fetchone()
    return row[0] if row else None


def find_measure_id(cur, title: str) -> Optional[int]:

    cur.execute(
        """
        SELECT measure_id
        FROM Measure
        WHERE title = %s
        LIMIT 1
        """,
        (title,),
    )
    row = cur.fetchone()
    return row[0] if row else None


def load_pod_links():
    if not DATA_PATH.exists():
        raise FileNotFoundError(f"CSV not found at {DATA_PATH}")

    conn = get_connection()
    created_symptom_links = 0
    created_measure_links = 0
    skipped_rows = 0

    with conn, conn.cursor() as cur, DATA_PATH.open(
        newline="", encoding="utf-8"
    ) as f:
        reader = csv.DictReader(f)

        for row in reader:
            pod_label = (row.get("podLabel") or "").strip()
            pod_scientific = (row.get("podScientificName") or "").strip() or None
            pod_type = (row.get("podType") or "").strip().lower()

            if not pod_label or not pod_type:
                skipped_rows += 1
                continue

            pod_id = find_pod_id(cur, pod_label, pod_scientific, pod_type)
            if pod_id is None:
             #   print(
             #       f" PoD not found in DB for row: "
             #       f"podLabel={pod_label!r}, podScientificName={pod_scientific!r}, podType={pod_type!r}"
            #  )
                skipped_rows += 1
                continue

            raw_symptoms = (row.get("symptomDescriptions") or "").strip()
            if raw_symptoms:
                for part in raw_symptoms.split(";"):
                    desc = part.strip()
                    if not desc:
                        continue
                    symptom_id = find_symptom_id(cur, desc)
                    if symptom_id is None:
                        print(f" Symptom description not found in Symptom table: {desc!r}")
                        continue

                    cur.execute(
                        """
                        INSERT INTO PoDSymptomJunction (pest_disease_id, symptom_id)
                        VALUES (%s, %s)
                        ON CONFLICT (pest_disease_id, symptom_id) DO NOTHING
                        """,
                        (pod_id, symptom_id),
                    )
                    if cur.rowcount > 0:
                        created_symptom_links += 1

            raw_measures = (row.get("measureTitles") or "").strip()
            if raw_measures:
                for part in raw_measures.split(";"):
                    title = part.strip()
                    if not title:
                        continue
                    measure_id = find_measure_id(cur, title)
                    if measure_id is None:
                        print(f" Measure title not found in Measure table: {title!r}")
                        continue

                    cur.execute(
                        """
                        INSERT INTO PoDMeasureJunction (pest_disease_id, measure_id)
                        VALUES (%s, %s)
                        ON CONFLICT (pest_disease_id, measure_id) DO NOTHING
                        """,
                        (pod_id, measure_id),
                    )
                    if cur.rowcount > 0:
                        created_measure_links += 1

        conn.commit()

  #  print(f"Created PoD–Symptom links: {created_symptom_links}")
  #   print(f"Created PoD–Measure links: {created_measure_links}")
  #  print(f"Skipped PoD rows (no match or invalid): {skipped_rows}")


if __name__ == "__main__":
    load_pod_links()