import os

os.environ.setdefault("DATABASE_URL", "postgresql://test@localhost/test")

from fastapi.testclient import TestClient  # noqa: E402

from app.database import get_db_connection  # noqa: E402
from app.main import app  # noqa: E402

ROW = (
    859, "Blight", "Phytophthora nicotianae", "disease", None, "chromista", "PHYTNN",
    "https://gd.eppo.int/taxon/PHYTNN",
    [{"plant_id": 26, "common_name": "Tomato", "plant_type": "fruit vegetable",
      "host_class": "Major host"}],
    35,
)


class FakeCursor:
    def __init__(self, rows):
        self.rows = rows
        self.params = None

    async def __aenter__(self):
        return self

    async def __aexit__(self, *exc):
        return False

    async def execute(self, sql, params=None):
        self.params = params

    async def fetchall(self):
        return self.rows


class FakeConn:
    def __init__(self, rows):
        self.cur = FakeCursor(rows)

    def cursor(self):
        return self.cur


def client_with(rows):
    conn = FakeConn(rows)

    async def override():
        yield conn

    app.dependency_overrides[get_db_connection] = override
    # no lifespan: the pool is never opened
    return TestClient(app), conn


def test_search_returns_items_with_hosts_and_total():
    client, conn = client_with([ROW])
    res = client.get("/pestordisease/search", params={"query": " Blight ", "type": "disease"})
    assert res.status_code == 200
    body = res.json()
    assert body["total"] == 35
    assert body["items"][0]["scientific_name"] == "Phytophthora nicotianae"
    assert body["items"][0]["hosts"][0]["common_name"] == "Tomato"
    assert conn.cur.params["q"] == "blight"
    assert conn.cur.params["like"] == "%blight%"
    assert conn.cur.params["type"] == "disease"


def test_search_without_results_has_total_zero():
    client, _ = client_with([])
    res = client.get("/pestordisease/search")
    assert res.json() == {"total": 0, "items": []}


def test_search_rejects_unknown_type():
    client, _ = client_with([])
    assert client.get("/pestordisease/search", params={"type": "weed"}).status_code == 422
