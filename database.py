import config
from psycopg import AsyncConnection

conn: AsyncConnection = None

async def get_db_connection() -> AsyncConnection:
    global conn
    return conn