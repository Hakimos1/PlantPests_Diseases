"""Shared database connection for the ETL scripts (reads DATABASE_URL from apps/api/.env)."""
import os
from pathlib import Path

import psycopg
from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BACKEND_DIR / "data"

load_dotenv(BACKEND_DIR / ".env")


def get_connection() -> psycopg.Connection:
    url = os.getenv("DATABASE_URL")
    if not url:
        raise RuntimeError("DATABASE_URL is not set (see apps/api/.env.example)")
    return psycopg.connect(url, prepare_threshold=None)
