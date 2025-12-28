from backend import config
from psycopg import AsyncConnection

conn: AsyncConnection = None

def get_db_connection() -> AsyncConnection:
    global conn
    return conn