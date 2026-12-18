"""Tests for the EPPO client. No real network: httpx.MockTransport plays the server."""

import httpx
import pytest

from app.clients import eppo as eppo_module
from app.clients.eppo import EppoAuthError, EppoClient, EppoError, EppoNotFoundError

TOMATO = {"eppocode": "LYPES", "prefname": "Solanum lycopersicum", "is_active": True}


def make_client(handler, **kwargs) -> EppoClient:
    return EppoClient("test-key", transport=httpx.MockTransport(handler), **kwargs)


@pytest.fixture(autouse=True)
def no_sleep(monkeypatch):
    # Retries wait with time.sleep; tests should not.
    monkeypatch.setattr(eppo_module.time, "sleep", lambda _s: None)


def test_sends_key_in_header_and_returns_json():
    seen = {}

    def handler(request: httpx.Request) -> httpx.Response:
        seen["url"] = str(request.url)
        seen["key"] = request.headers.get("X-Api-Key")
        return httpx.Response(200, json=TOMATO)

    with make_client(handler) as client:
        assert client.overview("lypes") == TOMATO

    assert seen["url"] == "https://api.eppo.int/gd/v2/taxons/taxon/LYPES/overview"
    assert seen["key"] == "test-key"
    assert "test-key" not in seen["url"]


def test_401_raises_auth_error():
    def handler(request):
        return httpx.Response(401, json={"error": "API key is missing"})

    with make_client(handler) as client, pytest.raises(EppoAuthError, match="missing"):
        client.overview("LYPES")


def test_404_raises_not_found():
    def handler(request):
        return httpx.Response(404, json={"error": "not found"})

    with make_client(handler) as client, pytest.raises(EppoNotFoundError):
        client.overview("XXXXXX")


def test_retries_on_429_then_succeeds():
    calls = []

    def handler(request):
        calls.append(1)
        if len(calls) < 3:
            return httpx.Response(429, headers={"Retry-After": "1"})
        return httpx.Response(200, json=TOMATO)

    with make_client(handler) as client:
        assert client.overview("LYPES") == TOMATO
    assert len(calls) == 3


def test_gives_up_after_max_retries():
    def handler(request):
        return httpx.Response(503)

    with make_client(handler, max_retries=2) as client, pytest.raises(EppoError, match="Giving up"):
        client.overview("LYPES")


def test_name2codes_sends_query_params():
    seen = {}

    def handler(request):
        seen["params"] = dict(request.url.params)
        return httpx.Response(200, json=[{"eppocode": "LYPES", "preferred": False}])

    with make_client(handler) as client:
        client.name2codes("tomato")
    assert seen["params"] == {"name": "tomato", "onlyPreferred": "false"}


def test_empty_key_fails_early():
    with pytest.raises(EppoAuthError):
        EppoClient("")
