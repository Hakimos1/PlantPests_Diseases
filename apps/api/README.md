# PPD API

FastAPI backend. Talks to the Supabase Postgres database.

## Setup

Needs [uv](https://docs.astral.sh/uv/).

```bash
uv sync                                  # creates .venv and installs everything
cp .env.example .env                     # then paste your Supabase DATABASE_URL
uv run uvicorn app.main:app --reload     # http://127.0.0.1:8000/docs
```

## Load the CSV data (only for a fresh, empty database)

```bash
uv run python -m etl.run_all
```

## EPPO data (pests and diseases)

The pests/diseases and their host plants come from the
[EPPO Global Database](https://gd.eppo.int). Needs the migration
`supabase/migrations/20261218150000_eppo_integration.sql`.

```bash
uv run python -m etl.eppo.run --no-extract   # load data/eppo/*.csv, no EPPO key needed
uv run python -m etl.eppo.run                # download again (EPPO_API_KEY in .env), then load
```

Steps: `extract` (API -> `data/eppo/raw/`, cached, git-ignored) -> `transform`
(-> `data/eppo/pests.csv`, `host_links.csv`) -> `load` (upsert, safe to repeat).
Plant -> EPPO code mapping: `data/eppo_plant_codes.csv`.

Attribution required by EPPO: "EPPO (2026) EPPO Global Database. https://gd.eppo.int"
plus the download date (table `data_source`).

## Layout

- `app/` – FastAPI app (routes, services, models)
- `etl/` – CSV loaders, `etl/eppo/` EPPO pipeline
- `data/` – source CSV files
