"""Step 2 of the EPPO ETL: turn the raw EPPO JSON into two small CSV files.

Pure functions only, no network and no database, so every rule here is easy to test.

Output (committed to git, so loading works without an EPPO key):
- data/eppo/pests.csv       one row per pest/disease
- data/eppo/host_links.csv  one row per (plant code, pest code) with EPPO's host class
- data/eppo/meta.json       download date of the raw data (needed for the EPPO attribution)
"""

from __future__ import annotations

import csv
import json
import re
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from etl.eppo.extract import (
    EPPO_DIR,
    INCLUDED_HOST_CLASSES,
    RAW_DIR,
    read_legacy_codes,
    read_plant_codes,
)

PESTS_CSV = EPPO_DIR / "pests.csv"
HOST_LINKS_CSV = EPPO_DIR / "host_links.csv"
META_JSON = EPPO_DIR / "meta.json"

PEST_FIELDS = ["eppo_code", "name", "name_de", "scientific_name", "type", "organism_group"]
HOST_LINK_FIELDS = ["plant_eppo_code", "pest_eppo_code", "host_class"]


def classify(taxonomy: list[dict[str, Any]]) -> tuple[str, str]:
    """Return (type, organism_group) from an EPPO taxonomy list.

    type is what the app already knows: "pest" (animals and parasitic plants that
    feed on the plant) or "disease" (pathogens: fungi, bacteria, viruses ...).
    """
    ranks = {t["type"]: t["prefname"] for t in taxonomy}
    kingdom = ranks.get("Kingdom", "")
    phylum = ranks.get("Phylum", "")
    klass = ranks.get("Class", "")
    family = ranks.get("Family", "")

    if kingdom == "Animalia":
        if klass == "Insecta":
            return "pest", "insect"
        if klass == "Arachnida":
            return "pest", "mite"
        if phylum == "Nematoda":
            return "pest", "nematode"
        if phylum == "Mollusca":
            return "pest", "mollusc"
        return "pest", "animal"
    if kingdom == "Plantae":
        return "pest", "parasitic plant"
    if kingdom == "Fungi":
        return "disease", "fungus"
    if kingdom == "Chromista":
        return "disease", "oomycete" if phylum == "Oomycota" else "chromist"
    if kingdom == "Bacteria":
        return "disease", "phytoplasma" if klass == "Mollicutes" else "bacterium"
    if kingdom == "Viruses and viroids":
        return "disease", "viroid" if family.endswith("viroidae") else "virus"
    if kingdom == "Protista":
        return "disease", "protist"
    raise ValueError(f"Unknown kingdom {kingdom!r} in taxonomy {ranks}")


def pick_names(names: list[dict[str, Any]], prefname: str) -> tuple[str, str | None, str]:
    """Return (english name, german name or None, scientific name).

    EPPO lists the scientific name as the preferred latin ("la") name. Common names
    have no "preferred" flag, so we take the first one EPPO lists per language.
    The English name falls back to the scientific name, because the app needs a name.
    """
    scientific = next(
        (n["fullname"] for n in names if n["lang_iso"] == "la" and n["preferred"]), prefname
    )
    english = next((n["fullname"] for n in names if n["lang_iso"] == "en"), None)
    german = next((n["fullname"] for n in names if n["lang_iso"] == "de"), None)
    return _clean(english) or scientific, _clean(german), scientific


def _clean(name: str | None) -> str | None:
    """EPPO common names are often host specific: "late blight of potato" (en),
    "Braunfäule: Kartoffel" (de). Our host links already say which plants are
    affected, so we keep only the general part and capitalize it."""
    if not name:
        return None
    name = name.split(":")[0]
    name = re.sub(r"\s+of\s+[^,]+$", "", name).strip()
    return name[:1].upper() + name[1:]


def build_rows(raw_dir: Path = RAW_DIR) -> tuple[list[dict], list[dict]]:
    """Read the raw cache and return (pest rows, host link rows)."""
    links: dict[tuple[str, str], str] = {}
    prefnames: dict[str, str] = {}

    for plant_code in sorted({p.eppo_code for p in read_plant_codes()}):
        for pest in _load(raw_dir, plant_code, "pests") or []:
            if pest["class_label"] not in INCLUDED_HOST_CLASSES:
                continue
            links[(plant_code, pest["eppocode"])] = pest["class_label"]
            prefnames[pest["eppocode"]] = pest["prefname"]

    for code in read_legacy_codes().values():
        prefnames.setdefault(code, code)

    pest_rows = []
    for code in sorted(prefnames):
        taxonomy = _load(raw_dir, code, "taxonomy")
        names = _load(raw_dir, code, "names") or []
        if not taxonomy:
            print(f"   skip {code}: no taxonomy")
            continue
        pod_type, group = classify(taxonomy)
        name, name_de, scientific = pick_names(names, prefnames[code])
        pest_rows.append(
            {
                "eppo_code": code,
                "name": name,
                "name_de": name_de or "",
                "scientific_name": scientific,
                "type": pod_type,
                "organism_group": group,
            }
        )

    known = {r["eppo_code"] for r in pest_rows}
    link_rows = [
        {"plant_eppo_code": plant, "pest_eppo_code": pest, "host_class": host_class}
        for (plant, pest), host_class in sorted(links.items())
        if pest in known
    ]
    return pest_rows, link_rows


def has_raw_data(raw_dir: Path = RAW_DIR) -> bool:
    return any(raw_dir.glob("*_pests.json"))


def transform(raw_dir: Path = RAW_DIR) -> tuple[int, int]:
    if not has_raw_data(raw_dir):
        # Never overwrite the committed CSVs with empty ones.
        raise RuntimeError(f"No raw EPPO data in {raw_dir}. Run the extract step first.")
    pest_rows, link_rows = build_rows(raw_dir)
    _write_csv(PESTS_CSV, PEST_FIELDS, pest_rows)
    _write_csv(HOST_LINKS_CSV, HOST_LINK_FIELDS, link_rows)
    newest = max(p.stat().st_mtime for p in raw_dir.glob("*.json"))
    downloaded_at = datetime.fromtimestamp(newest, UTC).date().isoformat()
    META_JSON.write_text(json.dumps({"downloaded_at": downloaded_at}) + "\n", encoding="utf-8")
    print(f"   wrote {len(pest_rows)} pests and {len(link_rows)} host links")
    return len(pest_rows), len(link_rows)


def _load(raw_dir: Path, code: str, service: str) -> Any:
    path = raw_dir / f"{code}_{service}.json"
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else None


def _write_csv(path: Path, fields: list[str], rows: list[dict]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fields, lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)
