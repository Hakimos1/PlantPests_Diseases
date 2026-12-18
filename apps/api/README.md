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

## Layout

- `app/` – FastAPI app (routes, services, models)
- `etl/` – CSV loaders
- `data/` – source CSV files
