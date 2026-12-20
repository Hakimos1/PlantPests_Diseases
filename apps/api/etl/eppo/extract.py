"""Step 1 of the EPPO ETL: download raw JSON from the EPPO API into a local file cache.

For every plant in data/eppo_plant_codes.csv we fetch its pests, and for every pest
that is linked as a real host (see INCLUDED_HOST_CLASSES) we fetch its taxonomy and names.

Every answer is stored as data/eppo/raw/<CODE>_<service>.json. A second run reads the
files instead of calling EPPO again, so only new codes cost API calls. Use refresh=True
(``--refresh`` in etl.eppo.run) to download everything again.
"""

from __future__ import annotations

import csv
import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from app.clients.eppo import EppoClient, EppoNotFoundError
from etl.db import DATA_DIR

PLANT_CODES_CSV = DATA_DIR / "eppo_plant_codes.csv"
# Old hand-curated rows (with symptoms/measures) whose EPPO code is not found via the plants.
LEGACY_CODES_CSV = DATA_DIR / "eppo_legacy_codes.csv"
EPPO_DIR = DATA_DIR / "eppo"
RAW_DIR = EPPO_DIR / "raw"

# EPPO host classifications we treat as "this plant really gets this pest".
# Left out on purpose: Experimental, Doubtful host, Non-host, Wild/Weed, Alternate.
INCLUDED_HOST_CLASSES = {"Major host", "Host"}


@dataclass(frozen=True)
class PlantCode:
    common_name: str
    scientific_name: str
    eppo_code: str
    plant_type: str
    image: str  # file name in the Supabase Storage bucket plant-images (<slug>.webp)


def read_plant_codes(path: Path = PLANT_CODES_CSV) -> list[PlantCode]:
    with path.open(encoding="utf-8", newline="") as f:
        return [PlantCode(**row) for row in csv.DictReader(f)]


def read_legacy_codes(path: Path = LEGACY_CODES_CSV) -> dict[str, str]:
    """scientific name of an old row -> EPPO code"""
    with path.open(encoding="utf-8", newline="") as f:
        return {row["scientific_name"]: row["eppo_code"] for row in csv.DictReader(f)}


def cached(
    client: EppoClient, code: str, service: str, raw_dir: Path = RAW_DIR, refresh: bool = False
) -> Any:
    """Return EPPO's answer for (code, service), from the file cache when possible.

    A 404 is cached as ``null`` so unknown codes are not asked for again.
    """
    path = raw_dir / f"{code}_{service}.json"
    if path.exists() and not refresh:
        return json.loads(path.read_text(encoding="utf-8"))

    try:
        data = client.taxon(code, service)
    except EppoNotFoundError:
        data = None
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    return data


def extract(client: EppoClient, refresh: bool = False) -> set[str]:
    """Download everything the transform step needs. Returns the pest codes."""
    plants = read_plant_codes()
    pest_codes: set[str] = set()

    for code in sorted({p.eppo_code for p in plants}):
        pests = cached(client, code, "pests", refresh=refresh) or []
        pest_codes |= {p["eppocode"] for p in pests if p["class_label"] in INCLUDED_HOST_CLASSES}
    pest_codes |= set(read_legacy_codes().values())
    print(f"   {len(plants)} plants -> {len(pest_codes)} pests/diseases")

    for i, code in enumerate(sorted(pest_codes), 1):
        cached(client, code, "taxonomy", refresh=refresh)
        cached(client, code, "names", refresh=refresh)
        if i % 100 == 0:
            print(f"   {i}/{len(pest_codes)} fetched")
    return pest_codes
