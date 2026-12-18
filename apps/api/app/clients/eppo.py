"""Thin client for the EPPO Global Database REST API (v2).

Docs and API key: https://data.eppo.int
The key is sent in the ``X-Api-Key`` header, never in the URL.

This module only talks HTTP and returns the parsed JSON as it comes from EPPO.
Turning that JSON into our own models (and into database rows) happens elsewhere.

Smoke test from apps/api:
    uv run python -m app.clients.eppo LYPES overview
    uv run python -m app.clients.eppo LYPES pests --save tests/fixtures/eppo
"""

from __future__ import annotations

import json
import time
from pathlib import Path
from typing import Any

import httpx

DEFAULT_BASE_URL = "https://api.eppo.int/gd/v2"

# Endpoints under /taxons/taxon/{code}/ that this project uses.
TAXON_SERVICES = ("overview", "names", "taxonomy", "hosts", "pests", "categorization")


class EppoError(Exception):
    """Base error for everything that goes wrong talking to EPPO."""


class EppoAuthError(EppoError):
    """401/403: key missing, wrong or not allowed for this service."""


class EppoNotFoundError(EppoError):
    """404: unknown EPPO code or path."""


class EppoClient:
    """Small synchronous EPPO client.

    Use it as a context manager so the HTTP connection is closed again:

        with EppoClient.from_settings() as eppo:
            tomato = eppo.overview("LYPES")
    """

    def __init__(
        self,
        api_key: str,
        base_url: str = DEFAULT_BASE_URL,
        *,
        timeout: float = 20.0,
        max_retries: int = 3,
        transport: httpx.BaseTransport | None = None,
    ) -> None:
        if not api_key:
            raise EppoAuthError("EPPO_API_KEY is empty. Put it in apps/api/.env.")
        self.max_retries = max_retries
        self._http = httpx.Client(
            base_url=base_url.rstrip("/"),
            headers={"X-Api-Key": api_key, "Accept": "application/json"},
            timeout=timeout,
            transport=transport,  # tests pass a fake transport here
        )

    @classmethod
    def from_settings(cls) -> EppoClient:
        # Imported here so the client can be used (and tested) without a DATABASE_URL.
        from app.config import get_settings

        s = get_settings()
        return cls(api_key=s.EPPO_API_KEY or "", base_url=s.EPPO_BASE_URL)

    # --- context manager -------------------------------------------------
    def __enter__(self) -> EppoClient:
        return self

    def __exit__(self, *exc: object) -> None:
        self.close()

    def close(self) -> None:
        self._http.close()

    # --- core request ----------------------------------------------------
    def get(self, path: str, params: dict[str, Any] | None = None) -> Any:
        """GET a path below the base URL and return the parsed JSON.

        Retries on 429 (rate limit) and 5xx with a growing wait. Other errors raise.
        """
        for attempt in range(self.max_retries + 1):
            try:
                response = self._http.get(path, params=params)
            except httpx.TransportError as exc:  # network down, DNS, timeout ...
                if attempt == self.max_retries:
                    raise EppoError(f"Network error for {path}: {exc}") from exc
                time.sleep(2**attempt)
                continue

            if response.status_code == 429 or response.status_code >= 500:
                if attempt == self.max_retries:
                    break
                time.sleep(_retry_after(response, default=2**attempt))
                continue

            if response.status_code in (401, 403):
                raise EppoAuthError(f"{response.status_code} for {path}: {_error_text(response)}")
            if response.status_code == 404:
                raise EppoNotFoundError(f"404 for {path}: {_error_text(response)}")
            response.raise_for_status()
            return response.json()

        raise EppoError(
            f"Giving up on {path} after {self.max_retries + 1} attempts "
            f"(last status {response.status_code})"
        )

    # --- endpoints -------------------------------------------------------
    def taxon(self, code: str, service: str = "overview") -> Any:
        if service not in TAXON_SERVICES:
            raise ValueError(f"Unknown service {service!r}, use one of {TAXON_SERVICES}")
        return self.get(f"/taxons/taxon/{code.upper()}/{service}")

    def overview(self, code: str) -> dict[str, Any]:
        return self.taxon(code, "overview")

    def names(self, code: str) -> Any:
        return self.taxon(code, "names")

    def taxonomy(self, code: str) -> Any:
        return self.taxon(code, "taxonomy")

    def hosts(self, code: str) -> Any:
        """Host plants of a pest."""
        return self.taxon(code, "hosts")

    def pests(self, code: str) -> Any:
        """Pests of a host plant."""
        return self.taxon(code, "pests")

    def name2codes(self, name: str, only_preferred: bool = False) -> Any:
        """Look up EPPO codes for a scientific or common name."""
        return self.get(
            "/tools/name2codes",
            params={"name": name, "onlyPreferred": str(only_preferred).lower()},
        )


def _retry_after(response: httpx.Response, default: float) -> float:
    value = response.headers.get("Retry-After")
    try:
        return float(value) if value else default
    except ValueError:
        return default


def _error_text(response: httpx.Response) -> str:
    try:
        return response.json().get("error", response.text)
    except (ValueError, AttributeError):
        return response.text


def _main() -> None:
    import argparse

    parser = argparse.ArgumentParser(description="Call the EPPO API and print the JSON.")
    parser.add_argument("code", help="EPPO code, e.g. LYPES (tomato)")
    parser.add_argument("service", nargs="?", default="overview", choices=TAXON_SERVICES)
    parser.add_argument("--save", metavar="DIR", help="also write <CODE>_<service>.json to DIR")
    args = parser.parse_args()

    with EppoClient.from_settings() as eppo:
        data = eppo.taxon(args.code, args.service)

    text = json.dumps(data, indent=2, ensure_ascii=False)
    if args.save:
        out = Path(args.save) / f"{args.code.upper()}_{args.service}.json"
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(text + "\n", encoding="utf-8")
        print(f"saved {out}")
    else:
        print(text)


if __name__ == "__main__":
    _main()
