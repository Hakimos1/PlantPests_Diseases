"""Photo, credit and a short summary for a pest/disease, found by its EPPO code.

Path: Wikidata (item with EPPO code P3031, found with the normal search API, which
is much more reliable than the SPARQL endpoint) -> image (P18) and English Wikipedia
article -> Commons for the photo's licence and author, Wikipedia for the summary.

Only freely licensed photos are used (CC0, public domain, CC BY, CC BY-SA), and the
app must show author + licence next to them. Wikipedia text is CC BY-SA: we keep a
3-sentence intro plus the link to the article.

The parsing helpers are pure functions so they can be tested without network.
"""

from __future__ import annotations

import re
from dataclasses import dataclass

import httpx

WIKIDATA_API = "https://www.wikidata.org/w/api.php"
COMMONS_API = "https://commons.wikimedia.org/w/api.php"
WIKIPEDIA_API = "https://en.wikipedia.org/w/api.php"
# Wikimedia asks every client to identify itself.
USER_AGENT = "PPD-plant-guide/0.1 (student project; httpx)"
FREE_LICENCE = re.compile(r"^(cc0|public domain|pd\b|cc by(-sa)? [0-9.]+)", re.IGNORECASE)
THUMB_WIDTH = 640


@dataclass
class PodMedia:
    image_url: str | None = None
    image_author: str | None = None
    image_license: str | None = None
    image_source_url: str | None = None
    summary: str | None = None
    summary_url: str | None = None


def search_params(eppo_code: str) -> dict:
    """Wikidata search for the item that carries this EPPO code (property P3031)."""
    if not re.fullmatch(r"[0-9A-Z]{3,10}", eppo_code):
        raise ValueError(f"not an EPPO code: {eppo_code!r}")
    return {
        "action": "query", "format": "json", "list": "search", "srlimit": 1,
        "srsearch": f"haswbstatement:P3031={eppo_code}",
    }


def parse_search(data: dict) -> str | None:
    """Return the Wikidata item id (Q...) of the first hit."""
    hits = data.get("query", {}).get("search", [])
    return hits[0]["title"] if hits else None


def parse_entity(data: dict, qid: str) -> tuple[str | None, str | None]:
    """Return (Commons file name from P18, English Wikipedia title) of a Wikidata item."""
    entity = data.get("entities", {}).get(qid, {})
    file_name = None
    for claim in entity.get("claims", {}).get("P18", []):
        value = claim.get("mainsnak", {}).get("datavalue", {}).get("value")
        if value:
            file_name = value
            break
    title = entity.get("sitelinks", {}).get("enwiki", {}).get("title")
    return file_name, title


def parse_wikipedia(data: dict) -> tuple[str | None, str | None, str | None]:
    """Return (summary, article url, lead image file name) from a Wikipedia answer."""
    pages = data.get("query", {}).get("pages", [])
    if not pages or pages[0].get("missing"):
        return None, None, None
    page = pages[0]
    summary = (page.get("extract") or "").strip() or None
    return summary, page.get("fullurl"), page.get("pageimage")


def parse_imageinfo(data: dict) -> PodMedia | None:
    """Photo url + credit from a Commons imageinfo answer, or None if not free."""
    pages = data.get("query", {}).get("pages", [])
    if not pages or "imageinfo" not in pages[0]:
        return None
    info = pages[0]["imageinfo"][0]
    meta = info.get("extmetadata", {})
    licence = meta.get("LicenseShortName", {}).get("value", "").strip()
    if not FREE_LICENCE.match(licence):
        return None
    author = re.sub(r"<[^>]+>", "", meta.get("Artist", {}).get("value", "")).strip()
    return PodMedia(
        image_url=info.get("thumburl") or info.get("url"),
        image_author=re.sub(r"\s+", " ", author)[:200] or None,
        image_license=licence,
        image_source_url=info.get("descriptionurl"),
    )


async def find_media(client: httpx.AsyncClient, eppo_code: str) -> PodMedia:
    """Look everything up. Network errors are raised, so the caller can retry later."""
    r = await client.get(WIKIDATA_API, params=search_params(eppo_code))
    r.raise_for_status()
    qid = parse_search(r.json())
    if not qid:
        return PodMedia()
    r = await client.get(WIKIDATA_API, params={
        "action": "wbgetentities", "format": "json", "ids": qid,
        "props": "claims|sitelinks", "sitefilter": "enwiki",
    })
    r.raise_for_status()
    file_name, title = parse_entity(r.json(), qid)

    media = PodMedia()
    if title:
        r = await client.get(WIKIPEDIA_API, params={
            "action": "query", "format": "json", "formatversion": 2, "redirects": 1,
            "prop": "extracts|pageimages|info", "inprop": "url",
            "exintro": 1, "explaintext": 1, "exsentences": 3, "piprop": "name",
            "titles": title,
        })
        r.raise_for_status()
        media.summary, media.summary_url, lead_image = parse_wikipedia(r.json())
        file_name = file_name or lead_image

    if file_name:
        r = await client.get(COMMONS_API, params={
            "action": "query", "format": "json", "formatversion": 2,
            "prop": "imageinfo", "iiprop": "url|extmetadata", "iiurlwidth": THUMB_WIDTH,
            "titles": f"File:{file_name}",
        })
        r.raise_for_status()
        photo = parse_imageinfo(r.json())
        if photo:
            media.image_url = photo.image_url
            media.image_author = photo.image_author
            media.image_license = photo.image_license
            media.image_source_url = photo.image_source_url
    return media


def make_client() -> httpx.AsyncClient:
    return httpx.AsyncClient(
        headers={"User-Agent": USER_AGENT}, timeout=10, follow_redirects=True
    )
