-- EPPO Global Database as the backbone for pests and diseases.
-- Adds EPPO codes, a finer organism group, host classes and source tracking.
-- Data is loaded afterwards with: uv run python -m etl.eppo.run (from apps/api)

-- Plants: EPPO code of the host plant. Not unique, e.g. pumpkin and zucchini are both CUUPE.
alter table plant add column if not exists eppo_code varchar(10);
create index if not exists plant_eppo_code_idx on plant (eppo_code);

-- Pests/diseases: EPPO code is the stable key for everything that came from EPPO.
alter table pestordisease add column if not exists eppo_code varchar(10) unique;
alter table pestordisease add column if not exists name_de varchar;
alter table pestordisease add column if not exists organism_group varchar
    check (organism_group in ('insect', 'mite', 'nematode', 'mollusc', 'animal',
                              'parasitic plant', 'fungus', 'oomycete', 'chromist',
                              'bacterium', 'phytoplasma', 'virus', 'viroid', 'protist'));
alter table pestordisease add column if not exists source varchar not null default 'legacy'
    check (source in ('legacy', 'eppo'));
alter table pestordisease add column if not exists eppo_url varchar
    generated always as ('https://gd.eppo.int/taxon/' || eppo_code) stored;

-- Host links: how strongly EPPO rates the plant as a host ("Major host", "Host").
alter table pesthostjunction add column if not exists host_class varchar;
alter table pesthostjunction add column if not exists source varchar not null default 'legacy'
    check (source in ('legacy', 'eppo'));

-- Where data comes from. The EPPO licence asks for attribution plus the download date.
create table if not exists data_source (
    source_id          varchar primary key,
    name               varchar not null,
    url                varchar not null,
    license            varchar not null,
    citation           text not null,
    last_downloaded_at timestamptz
);

insert into data_source (source_id, name, url, license, citation)
values (
    'eppo',
    'EPPO Global Database',
    'https://gd.eppo.int',
    'EPPO Codes Open Data Licence (codes and names); other content © EPPO, cited',
    'EPPO (2026) EPPO Global Database. https://gd.eppo.int'
)
on conflict (source_id) do nothing;

alter table data_source enable row level security;
drop policy if exists "public read" on data_source;
create policy "public read" on data_source for select to anon, authenticated using (true);
