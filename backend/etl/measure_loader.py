import csv

from etl.db import DATA_DIR, get_connection

DATA_PATH = DATA_DIR / "measure_master.csv"


def load_measures():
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
            title = (row.get("title") or "").strip()
            if not title:
                continue

            category = (row.get("category") or "").strip() or None
            details = (row.get("details") or "").strip() or None

            # dupes
            cur.execute(
                """
                SELECT measure_id
                FROM Measure
                WHERE title = %s
                LIMIT 1
                """,
                (title,),
            )
            existing = cur.fetchone()
            if existing:
                reused += 1
                continue

            cur.execute(
                """
                INSERT INTO Measure (title, category, details)
                VALUES (%s, %s, %s)
                """,
                (title, category, details),
            )
            inserted += 1

        conn.commit()

#terminal
 #   print(f"Inserted measures: {inserted}")
 #   print(f"Reused/Skipped because already present: {reused}")


if __name__ == "__main__":
    load_measures()