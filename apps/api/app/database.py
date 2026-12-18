from collections.abc import AsyncIterator
from typing import Annotated

from fastapi import Depends
from psycopg import AsyncConnection
from psycopg_pool import AsyncConnectionPool

from app.config import settings

# Opened in app.main's lifespan, closed on shutdown.
pool = AsyncConnectionPool(
    conninfo=settings.DATABASE_URL,
    min_size=1,
    max_size=5,
    open=False,
    # Supabase's transaction pooler doesn't support prepared statements;
    # disabling them keeps both pooler modes working.
    kwargs={"prepare_threshold": None},
)


async def get_db_connection() -> AsyncIterator[AsyncConnection]:
    """FastAPI dependency: borrow a connection from the pool for one request."""
    async with pool.connection() as conn:
        yield conn


# Use as a parameter type in routes:  async def route(conn: DbConn): ...
DbConn = Annotated[AsyncConnection, Depends(get_db_connection)]
