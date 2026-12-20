import httpx

from app.clients import storage

BASE = "https://abc.supabase.co/"


def test_public_url():
    assert (
        storage.public_url(BASE, storage.PLANT_BUCKET, "kale.webp")
        == "https://abc.supabase.co/storage/v1/object/public/plant-images/kale.webp"
    )


def test_upload_sends_key_and_upsert():
    seen = {}

    def handler(request: httpx.Request) -> httpx.Response:
        seen["url"] = str(request.url)
        seen["headers"] = request.headers
        seen["body"] = request.content
        return httpx.Response(200, json={"Key": "plant-images/kale.webp"})

    with httpx.Client(transport=httpx.MockTransport(handler)) as client:
        url = storage.upload(client, BASE, "secret", storage.PLANT_BUCKET, "kale.webp", b"img", "image/webp")

    assert seen["url"] == "https://abc.supabase.co/storage/v1/object/plant-images/kale.webp"
    assert seen["headers"]["authorization"] == "Bearer secret"
    assert seen["headers"]["x-upsert"] == "true"
    assert seen["headers"]["content-type"] == "image/webp"
    assert seen["body"] == b"img"
    assert url.endswith("/object/public/plant-images/kale.webp")
