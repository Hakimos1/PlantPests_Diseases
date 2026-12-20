"""Supabase Storage: where the app's images live (not in the git repo).

Buckets (created in supabase/migrations/20261220163000_image_storage.sql):
- plant-images  one photo per plant, <slug>.webp, uploaded with scripts/upload_plant_images.py
- pod-images    pest/disease photos, copied from Wikimedia Commons on first request

Both buckets are public: anyone can read a file by its URL, only the service role key
can write. That key is a secret and stays in apps/api/.env, never in the frontend.
"""

from __future__ import annotations

import httpx

PLANT_BUCKET = "plant-images"
POD_BUCKET = "pod-images"
# Browsers may keep a file for a year. A changed photo gets a new file name or ?v=.
CACHE_CONTROL = "31536000"


def public_url(supabase_url: str, bucket: str, path: str) -> str:
    return f"{supabase_url.rstrip('/')}/storage/v1/object/public/{bucket}/{path}"


def _upload_request(supabase_url: str, key: str, bucket: str, path: str, content_type: str) -> dict:
    return {
        "url": f"{supabase_url.rstrip('/')}/storage/v1/object/{bucket}/{path}",
        "headers": {
            "Authorization": f"Bearer {key}",
            "apikey": key,
            "Content-Type": content_type,
            "Cache-Control": f"max-age={CACHE_CONTROL}",
            "x-upsert": "true",  # replace a file with the same name
        },
    }


def upload(
    client: httpx.Client, supabase_url: str, key: str, bucket: str, path: str,
    data: bytes, content_type: str,
) -> str:
    """Upload (or replace) one file and return its public URL."""
    req = _upload_request(supabase_url, key, bucket, path, content_type)
    client.post(req["url"], headers=req["headers"], content=data).raise_for_status()
    return public_url(supabase_url, bucket, path)


async def upload_async(
    client: httpx.AsyncClient, supabase_url: str, key: str, bucket: str, path: str,
    data: bytes, content_type: str,
) -> str:
    req = _upload_request(supabase_url, key, bucket, path, content_type)
    (await client.post(req["url"], headers=req["headers"], content=data)).raise_for_status()
    return public_url(supabase_url, bucket, path)
