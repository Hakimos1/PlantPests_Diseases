# etl/load_plants_from_csv.py

import csv
from pathlib import Path
import psycopg
from dotenv import load_dotenv
import os

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_PATH = BASE_DIR / "data" / "Plants_master.csv"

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

def load_plants():
    if not DATA_PATH.exists():
        raise FileNotFoundError(f"CSV not found at {DATA_PATH}")

    conn = get_connection()
    inserted = 0
    skipped = 0

    with conn, conn.cursor() as cur, DATA_PATH.open(newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)

        for row in reader:
            common_name = row["common_name"].strip()
            scientific_name = row["scientific_name"].strip() or None
            plant_type = row["plant_type"].strip() or None

            cur.execute(
                """
                SELECT plant_id
                FROM Plant
                WHERE (scientific_name IS NOT NULL AND scientific_name = %s)
                   OR (scientific_name IS NULL AND common_name = %s)
                """,
                (scientific_name, common_name),
            )
            existing = cur.fetchone()

            if existing:
                skipped += 1
                continue

            cur.execute(
                """
                INSERT INTO Plant (common_name, scientific_name, plant_type)
                VALUES (%s, %s, %s)
                """,
                (common_name, scientific_name, plant_type),
            )
            inserted += 1

#terminal
  #  print(f"Inserted {inserted} plants, skipped {skipped} existing.")

if __name__ == "__main__":
    load_plants()