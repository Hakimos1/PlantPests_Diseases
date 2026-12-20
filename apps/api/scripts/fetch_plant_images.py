"""Download candidate photos for plants that have no image yet.

Run from apps/api:
    uv run python -m scripts.fetch_plant_images            plants without a photo in Storage
    uv run python -m scripts.fetch_plant_images Kale Fig   only these plants

For every plant in data/eppo_plant_codes.csv whose photo is not yet in the Supabase
Storage bucket plant-images, this searches Wikimedia Commons for freely licensed photos (CC0, public
domain, CC BY, CC BY-SA) and saves up to 5 candidates per plant to
.cache/plant_images/<image name>/ together with candidates.json (author, licence,
source page). A human then picks one, cuts it out (transparent background) and
records the credit in data/plant_images.csv, then runs scripts.upload_plant_images.

The database is only read (which photos are in Storage already).
"""

from __future__ import annotations

import json
import re
import sys
import time
from pathlib import Path

import httpx

from app.clients import storage
from etl.db import get_connection
from etl.eppo.extract import read_plant_codes

API_DIR = Path(__file__).resolve().parent.parent
OUT_DIR = API_DIR / ".cache" / "plant_images"
COMMONS_API = "https://commons.wikimedia.org/w/api.php"
# Wikimedia asks every client to identify itself.
USER_AGENT = "PPD-plant-guide/0.1 (student project; httpx)"
FREE_LICENCE = re.compile(r"^(cc0|public domain|pd|cc by(-sa)? [0-9.]+)", re.IGNORECASE)
CANDIDATES_PER_PLANT = 5

# What the photo should show when the plant name alone finds the wrong thing.
SEARCH_TERMS = {
    "Spelt": "spelt grain",
    "Ginger": "ginger root",
    "Kiwi": "kiwifruit",
    "Lime": "lime fruit",
    "Date": "dates fruit",
    "Mandarin": "mandarin orange",
    "Common bean": "green beans",
    "Faba bean": "broad beans",
    "Cowpea": "black-eyed peas",
    "Alfalfa": "alfalfa",
    "Oil palm": "oil palm fruit",
    "Sesame": "sesame seeds",
    "Flax": "flax seeds",
    "Cotton": "cotton boll",
    "Hop": "hop cones",
    "Basil": "basil leaves",
    "Chicory": "chicory",
    "Chestnut": "sweet chestnuts",
    "Fig": "Ficus carica fruit",
    "Almond": "almonds",
    "Apricot": "apricots",
    "Blackberry": "blackberries",
    "Celeriac": "celeriac root",
    "Celery": "celery stalks",
    "Chinese cabbage": "napa cabbage",
    "Coconut": "coconut fruit",
    "Gooseberry": "gooseberries",
    "Guava": "guava fruit",
    "Leek": "leeks",
    "Melon": "cantaloupe melon",
    "Watermelon": "watermelon fruit",
    "Papaya": "papaya fruit",
    "Parsley": "parsley leaves",
    "Parsnip": "parsnips",
    "Passion fruit": "passion fruit Passiflora edulis",
    "Pistachio": "pistachios",
    "Rhubarb": "rhubarb stalks",
    "Kohlrabi": "kohlrabi bulb",
    "Cashew": "cashew nuts",
    "Okra": "okra pods",
    "Buckwheat": "buckwheat groats",
    "Proso millet": "proso millet seeds",
    "Sugarcane": "sugarcane stalks",
    "Taro": "taro corms",
    "Yam": "Dioscorea alata tuber",
}


def search(client: httpx.Client, query: str, limit: int = 10) -> list[dict]:
    params = {
        "action": "query", "format": "json", "formatversion": 2,
        "generator": "search", "gsrnamespace": 6, "gsrlimit": limit,
        "gsrsearch": f"{query} filetype:bitmap",
        "prop": "imageinfo", "iiprop": "url|extmetadata|mime", "iiurlwidth": 960,
    }
    for attempt in range(5):
        r = client.get(COMMONS_API, params=params)
        # When throttled, Wikimedia answers with an HTML page or a JSON "error".
        if r.status_code == 200 and r.text.startswith("{") and "error" not in r.json():
            break
        time.sleep(15 * (attempt + 1))
    else:
        raise RuntimeError(f"Commons keeps refusing ({r.status_code}): {r.text[:200]}")
    pages = sorted(r.json().get("query", {}).get("pages", []), key=lambda p: p["index"])
    found = []
    for page in pages:
        info = page["imageinfo"][0]
        meta = info.get("extmetadata", {})
        licence = meta.get("LicenseShortName", {}).get("value", "")
        if not FREE_LICENCE.match(licence) or info["mime"] not in ("image/jpeg", "image/png"):
            continue
        author = re.sub(r"<[^>]+>", "", meta.get("Artist", {}).get("value", "")).strip()
        found.append({
            "title": page["title"],
            "url": info.get("thumburl") or info["url"],
            "source_url": info["descriptionurl"],
            "license": licence,
            "license_url": meta.get("LicenseUrl", {}).get("value", ""),
            "author": author,
        })
    return found


def fetch(client: httpx.Client, name: str, folder: Path) -> int:
    term = SEARCH_TERMS.get(name, name)
    candidates: list[dict] = []
    for query in (f"{term} white background", f"{term} isolated", term):
        for c in search(client, query):
            if c["title"] not in {x["title"] for x in candidates}:
                candidates.append(c)
        if len(candidates) >= CANDIDATES_PER_PLANT:
            break
        time.sleep(3)
    candidates = candidates[:CANDIDATES_PER_PLANT]

    folder.mkdir(parents=True, exist_ok=True)
    for i, c in enumerate(candidates, 1):
        suffix = ".png" if c["url"].lower().endswith(".png") else ".jpg"
        c["file"] = f"{i}{suffix}"
        img = client.get(c["url"])
        img.raise_for_status()
        (folder / c["file"]).write_bytes(img.content)
        time.sleep(0.5)
    (folder / "candidates.json").write_text(
        json.dumps({"plant": name, "query": term, "candidates": candidates}, indent=1, ensure_ascii=False),
        encoding="utf-8",
    )
    return len(candidates)


def uploaded_images() -> set[str]:
    """File names that are already in the plant-images bucket."""
    with get_connection() as conn, conn.cursor() as cur:
        cur.execute("select name from storage.objects where bucket_id = %s", (storage.PLANT_BUCKET,))
        return {row[0] for row in cur.fetchall()}


def main() -> None:
    only = set(sys.argv[1:])
    have = set() if only else uploaded_images()
    plants = [
        p for p in read_plant_codes()
        if (p.common_name in only if only else p.image not in have)
    ]
    print(f"{len(plants)} plants without an image -> {OUT_DIR}")
    with httpx.Client(headers={"User-Agent": USER_AGENT}, timeout=60, follow_redirects=True) as client:
        for p in plants:
            folder = OUT_DIR / Path(p.image).stem
            done = folder / "candidates.json"
            if done.exists() and not only and json.loads(done.read_text(encoding="utf-8"))["candidates"]:
                print(f"   {p.common_name}: already downloaded")
                continue
            print(f"   {p.common_name}: {fetch(client, p.common_name, folder)} candidates")
    print("Done.")


if __name__ == "__main__":
    main()
