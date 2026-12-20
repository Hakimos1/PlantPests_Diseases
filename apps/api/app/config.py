from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

# Always apps/api/.env, no matter which folder a command is started from.
ENV_FILE = Path(__file__).resolve().parent.parent / ".env"


class Settings(BaseSettings):
    # Supabase: Project Settings -> Database -> Connection string -> "Session pooler"
    DATABASE_URL: str
    CORS_ORIGINS: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]

    # EPPO Global Database API, free key from https://data.eppo.int
    EPPO_API_KEY: str | None = None
    EPPO_BASE_URL: str = "https://api.eppo.int/gd/v2"
    GEMINI_API_KEY: str | None = None
    # Supabase Storage for images. Without the key, pest/disease photos stay
    # linked to Wikimedia Commons instead of being copied to Storage.
    SUPABASE_URL: str | None = None
    SUPABASE_SERVICE_ROLE_KEY: str | None = None
    GEMINI_MODEL: str ="gemini-3.8-flash"

    model_config = SettingsConfigDict(
        env_file=ENV_FILE,
        env_file_encoding="utf-8",
        case_sensitive=True,
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
