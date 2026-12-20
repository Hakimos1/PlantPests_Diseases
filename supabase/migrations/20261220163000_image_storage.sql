-- Images live in Supabase Storage instead of the git repo.
-- Public buckets: anyone can read a file by its URL. There are no insert/update
-- policies, so only the service role key (backend, scripts) can write.
--   plant-images  <slug>.webp per plant, uploaded with apps/api/scripts/upload_plant_images.py
--   pod-images    pest/disease photos, copied from Wikimedia Commons on first request
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('plant-images', 'plant-images', true, 2097152, array['image/webp','image/png','image/jpeg','image/svg+xml']),
  ('pod-images',   'pod-images',   true, 2097152, array['image/webp','image/png','image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
