-- Plant images by file name instead of by plant_id, more plants, and
-- pest/disease photos + short summaries that the API fetches on demand.

-- Plants: where the picture is and who made it. image_url is a path served by the
-- web app (/plants/<name>.png) or null (the app then shows a placeholder).
alter table plant add column if not exists image_url varchar;
alter table plant add column if not exists image_author varchar;
alter table plant add column if not exists image_license varchar;
alter table plant add column if not exists image_source_url varchar;

-- Pests/diseases: filled lazily by GET /pestordisease/{id}/media from Wikidata,
-- Wikimedia Commons and English Wikipedia (all free licences, credited in the UI).
-- media_checked_at is set even when nothing was found, so we don't ask again.
alter table pestordisease add column if not exists image_author varchar;
alter table pestordisease add column if not exists image_license varchar;
alter table pestordisease add column if not exists image_source_url varchar;
alter table pestordisease add column if not exists summary text;
alter table pestordisease add column if not exists summary_url varchar;
alter table pestordisease add column if not exists media_checked_at timestamptz;

-- Typo from the old CSV.
update plant set scientific_name = 'Vaccinium corymbosum'
where scientific_name = 'Vacccinium corymbosum';

-- Existing images, renamed from <plant_id>.png to <common name>.png.
update plant set image_url = '/plants/'
    || trim(both '-' from regexp_replace(lower(common_name), '[^a-z0-9]+', '-', 'g')) || '.png'
where image_url is null and plant_id between 12 and 63;
