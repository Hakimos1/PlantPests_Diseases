import csv

from etl.db import DATA_DIR, get_connection

DATA_PATH = DATA_DIR / "symptoms_master.csv"


def load_symptoms():
    if not DATA_PATH.exists():
        raise FileNotFoundError(f"CSV not found at {DATA_PATH}")

    conn = get_connection()
    inserted = 0
    reused = 0

    with conn, conn.cursor() as cur, DATA_PATH.open(
        newline="", encoding="utf-8"
    ) as f:
        reader = csv.DictReader(f)

        for row in reader:
            description = (row.get("description") or "").strip()
            if not description:
                continue

            location = (row.get("location") or "").strip() or None
            appearance = (row.get("appearance") or "").strip() or None
            color = (row.get("color") or "").strip() or None

           #dupes
            cur.execute(
                """
                SELECT symptom_id
                FROM Symptom
                WHERE description = %s
                LIMIT 1
                """,
                (description,),
            )
            existing = cur.fetchone()
            if existing:
                reused += 1
                continue

            cur.execute(
                """
                INSERT INTO Symptom (description, location, appearance, color)
                VALUES (%s, %s, %s, %s)
                """,
                (description, location, appearance, color),
            )
            inserted += 1

        conn.commit()

 #terminal
 #   print(f"Inserted symptoms: {inserted}")
 #   print(f"Reused/Skipped because already present: {reused}")


if __name__ == "__main__":
    load_symptoms()