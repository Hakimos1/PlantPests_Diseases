"""Tests for the Wikimedia lookup of pest/disease photos and summaries (no network)."""

import asyncio

import httpx
import pytest

from app.clients import wikimedia

SEARCH = {"query": {"search": [{"title": "Q130271"}]}}
ENTITY = {
    "entities": {
        "Q130271": {
            "claims": {"P18": [{"mainsnak": {"datavalue": {"value": "Colorado beetle.jpg"}}}]},
            "sitelinks": {"enwiki": {"title": "Colorado potato beetle"}},
        }
    }
}
WIKIPEDIA = {
    "query": {
        "pages": [
            {
                "title": "Colorado potato beetle",
                "fullurl": "https://en.wikipedia.org/wiki/Colorado_potato_beetle",
                "extract": "The Colorado potato beetle is a major pest of potato crops.",
                "pageimage": "Lead.jpg",
            }
        ]
    }
}


def imageinfo(licence: str) -> dict:
    return {
        "query": {
            "pages": [
                {
                    "imageinfo": [
                        {
                            "thumburl": "https://upload.wikimedia.org/thumb/640px-Colorado_beetle.jpg",
                            "url": "https://upload.wikimedia.org/Colorado_beetle.jpg",
                            "descriptionurl": "https://commons.wikimedia.org/wiki/File:Colorado_beetle.jpg",
                            "extmetadata": {
                                "LicenseShortName": {"value": licence},
                                "Artist": {"value": '<a href="//x">Jane  Doe</a>'},
                            },
                        }
                    ]
                }
            ]
        }
    }


def test_search_params_reject_anything_but_an_eppo_code():
    assert wikimedia.search_params("LPTNDE")["srsearch"] == "haswbstatement:P3031=LPTNDE"
    with pytest.raises(ValueError):
        wikimedia.search_params("X OR haswbstatement:P31")


def test_parse_search_and_entity():
    assert wikimedia.parse_search(SEARCH) == "Q130271"
    assert wikimedia.parse_search({"query": {"search": []}}) is None
    assert wikimedia.parse_entity(ENTITY, "Q130271") == ("Colorado beetle.jpg", "Colorado potato beetle")
    assert wikimedia.parse_entity({"entities": {"Q1": {}}}, "Q1") == (None, None)


def test_parse_wikipedia():
    summary, url, image = wikimedia.parse_wikipedia(WIKIPEDIA)
    assert summary.startswith("The Colorado potato beetle")
    assert url.endswith("Colorado_potato_beetle")
    assert image == "Lead.jpg"
    assert wikimedia.parse_wikipedia({"query": {"pages": [{"missing": True}]}}) == (None, None, None)


@pytest.mark.parametrize("licence", ["CC BY-SA 4.0", "CC BY 2.0", "CC0", "Public domain"])
def test_parse_imageinfo_accepts_free_licences(licence):
    media = wikimedia.parse_imageinfo(imageinfo(licence))
    assert media.image_license == licence
    assert media.image_author == "Jane Doe"  # html stripped, spaces squeezed
    assert media.image_url.endswith("640px-Colorado_beetle.jpg")


@pytest.mark.parametrize("licence", ["Fair use", "", "All rights reserved"])
def test_parse_imageinfo_rejects_non_free_images(licence):
    assert wikimedia.parse_imageinfo(imageinfo(licence)) is None


def run_find_media(handler) -> wikimedia.PodMedia:
    async def go():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            return await wikimedia.find_media(client, "LPTNDE")

    return asyncio.run(go())


def test_find_media_combines_all_three_sources():
    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.host == "www.wikidata.org":
            return httpx.Response(200, json=SEARCH if "list" in request.url.params else ENTITY)
        if request.url.host == "en.wikipedia.org":
            return httpx.Response(200, json=WIKIPEDIA)
        assert request.url.params["titles"] == "File:Colorado beetle.jpg"  # Wikidata image wins
        return httpx.Response(200, json=imageinfo("CC BY-SA 3.0"))

    media = run_find_media(handler)
    assert media.summary.startswith("The Colorado")
    assert media.image_license == "CC BY-SA 3.0"
    assert media.image_source_url.endswith("File:Colorado_beetle.jpg")


def test_find_media_with_nothing_on_wikidata_makes_one_call():
    calls = []

    def handler(request: httpx.Request) -> httpx.Response:
        calls.append(request.url.host)
        return httpx.Response(200, json={"query": {"search": []}})

    assert run_find_media(handler) == wikimedia.PodMedia()
    assert calls == ["www.wikidata.org"]


def test_find_media_raises_on_server_errors_so_the_route_can_retry_later():
    with pytest.raises(httpx.HTTPStatusError):
        run_find_media(lambda request: httpx.Response(503))
