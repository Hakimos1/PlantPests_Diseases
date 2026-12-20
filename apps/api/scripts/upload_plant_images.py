"""Upload plant photos to Supabase Storage and point plant.image_url at them.

Run from apps/api:
    uv run python -m scripts.upload_plant_images                  all files in .cache/plant_images_webp/
    uv run python -m scripts.upload_plant_images path/to/kale.png  only these files

The file name is the plant's slug from data/eppo_plant_codes.csv (column image, e.g.
kale.webp). PNG/JPG files are converted to WebP first (transparency is kept), so a
512px cut-out ends up at about 20-30 KB. A file with the same name is replaced.

Needs in apps/api/.env: DATABASE_URL, SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY
(Supabase dashboard -> Project Settings -> API Keys -> service_role / secret key).
Photo credits still go into data/plant_images.csv, the EPPO load copies them.
"""

from __future__ import annotations

import io
import os
import sys
from pathlib import Path

import httpx
from PIL import Image

from app.clients import storage
from etl.db import get_connection
from etl.eppo.extract import read_plant_codes

API_DIR = Path(__file__).resolve().parent.parent
DEFAULT_DIR = API_DIR / ".cache" / "plant_images_webp"
IMAGE_SUFFIXES = {".webp", ".png", ".jpg", ".jpeg"}


def to_webp(path: Path) -> bytes:
    if path.suffix.lower() == ".webp":
        return path.read_bytes()
    buf = io.BytesIO()
    Image.open(path).save(buf, "WEBP", quality=80, method=6, alpha_quality=90)
    return buf.getvalue()


def main() -> None:
    supabase_url = os.getenv("SUPABASE_URL")
    key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
    if not supabase_url or not key:
        raise SystemExit("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in apps/api/.env")

    files = [Path(a) for a in sys.argv[1:]] or sorted(DEFAULT_DIR.iterdir())
    files = [f for f in files if f.suffix.lower() in IMAGE_SUFFIXES]
    by_image = {p.image: p for p in read_plant_codes()}

    uploaded: list[tuple[str, str]] = []  # (public url, common name)
    with httpx.Client(timeout=60) as client:
        for f in files:
            name = f"{f.stem}.webp"
            plant = by_image.get(name)
            if plant is None:
                print(f"   skip {f.name}: no plant with image '{name}' in eppo_plant_codes.csv")
                continue
            data = to_webp(f)
            url = storage.upload(client, supabase_url, key, storage.PLANT_BUCKET, name, data, "image/webp")
            uploaded.append((url, plant.common_name))
            print(f"   {name}: {len(data) // 1024} KB")

    with get_connection() as conn, conn.cursor() as cur:
        cur.executemany(
            "update plant set image_url = %s where common_name = %s", uploaded
        )
    print(f"Done: {len(uploaded)} images uploaded, plant.image_url updated.")


if __name__ == "__main__":
    main()
