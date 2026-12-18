-- Initial schema for Plant Pests & Diseases (rebuilt from docs/db-diagram.png).
-- Apply with the Supabase CLI (`supabase db push`) or paste into the SQL editor.

create table if not exists plant (
    plant_id        integer generated always as identity primary key,
    common_name     varchar not null,
    scientific_name varchar,
    plant_type      varchar
);

create table if not exists pestordisease (
    pest_disease_id integer generated always as identity primary key,
    name            varchar not null,
    scientific_name varchar,
    type            varchar not null check (type in ('pest', 'disease')),
    description     text,
    image_url       varchar
);

create table if not exists symptom (
    symptom_id  integer generated always as identity primary key,
    description text not null unique,
    location    varchar,
    appearance  varchar,
    color       varchar
);

create table if not exists measure (
    measure_id integer generated always as identity primary key,
    title      varchar not null unique,
    category   varchar,
    details    text
);

-- Junction tables (N:M)
create table if not exists pesthostjunction (
    plant_id        integer not null references plant (plant_id) on delete cascade,
    pest_disease_id integer not null references pestordisease (pest_disease_id) on delete cascade,
    primary key (plant_id, pest_disease_id)
);

create table if not exists podsymptomjunction (
    pest_disease_id integer not null references pestordisease (pest_disease_id) on delete cascade,
    symptom_id      integer not null references symptom (symptom_id) on delete cascade,
    primary key (pest_disease_id, symptom_id)
);

create table if not exists podmeasurejunction (
    pest_disease_id integer not null references pestordisease (pest_disease_id) on delete cascade,
    measure_id      integer not null references measure (measure_id) on delete cascade,
    primary key (pest_disease_id, measure_id)
);

-- Reverse lookups used by the diagnosis and filter queries
create index if not exists pesthostjunction_pod_idx   on pesthostjunction (pest_disease_id);
create index if not exists podsymptomjunction_sym_idx on podsymptomjunction (symptom_id);
create index if not exists podmeasurejunction_mea_idx on podmeasurejunction (measure_id);
create index if not exists plant_scientific_name_idx  on plant (scientific_name);
create index if not exists pod_scientific_name_idx    on pestordisease (scientific_name);

-- Row Level Security: the data is public reference data, so anyone may read it,
-- but only the backend/ETL (database owner, bypasses RLS) can write.
do $$
declare t text;
begin
    foreach t in array array['plant', 'pestordisease', 'symptom', 'measure',
                             'pesthostjunction', 'podsymptomjunction', 'podmeasurejunction']
    loop
        execute format('alter table %I enable row level security', t);
        execute format('drop policy if exists "public read" on %I', t);
        execute format('create policy "public read" on %I for select to anon, authenticated using (true)', t);
    end loop;
end $$;
