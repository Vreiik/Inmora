-- Perfiles de inmobiliarias y constructoras (catálogo público).

create table if not exists public.agencies (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  coverage_area text not null default '',
  description text not null default '',
  cover_image_url text,
  display_rating integer not null default 0 check (display_rating >= 0 and display_rating <= 5),
  reviews_count integer not null default 0 check (reviews_count >= 0)
);

create index if not exists agencies_name_lower_idx on public.agencies (lower(name));

alter table public.agencies enable row level security;

drop policy if exists "agencies_select_all" on public.agencies;
drop policy if exists "agencies_insert_auth" on public.agencies;
drop policy if exists "agencies_update_own" on public.agencies;
drop policy if exists "agencies_update_authenticated" on public.agencies;

create policy "agencies_select_all" on public.agencies for select using (true);
create policy "agencies_insert_auth" on public.agencies for insert
  with check (auth.role() = 'authenticated');
create policy "agencies_update_authenticated" on public.agencies for update
  using (auth.role() = 'authenticated');

create table if not exists public.developers (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  focus_area text not null default '',
  description text not null default '',
  cover_image_url text,
  display_rating integer not null default 0 check (display_rating >= 0 and display_rating <= 5),
  reviews_count integer not null default 0 check (reviews_count >= 0)
);

create index if not exists developers_name_lower_idx on public.developers (lower(name));

alter table public.developers enable row level security;

drop policy if exists "developers_select_all" on public.developers;
drop policy if exists "developers_insert_auth" on public.developers;
drop policy if exists "developers_update_own" on public.developers;
drop policy if exists "developers_update_authenticated" on public.developers;

create policy "developers_select_all" on public.developers for select using (true);
create policy "developers_insert_auth" on public.developers for insert
  with check (auth.role() = 'authenticated');
create policy "developers_update_authenticated" on public.developers for update
  using (auth.role() = 'authenticated');

-- IDs fijos para que la app pueda enlazarlos sin depender del orden de inserción.
insert into public.agencies (id, name, coverage_area, description, display_rating, reviews_count)
values
  (
    'a0000001-0000-4000-8000-000000000001',
    'Inmobiliaria Horizonte RM',
    'Las Condes · Vitacura',
    'Corretaje y arriendos en zona oriente.',
    4,
    62
  ),
  (
    'a0000002-0000-4000-8000-000000000002',
    'Metro Sur Propiedades',
    'Ñuñoa · La Florida',
    'Propiedades en comunas sur y metro.',
    5,
    41
  ),
  (
    'a0000003-0000-4000-8000-000000000003',
    'Casa & Llave',
    'Providencia · Santiago Centro',
    'Arriendo y venta en el centro y Providencia.',
    4,
    88
  )
on conflict (id) do nothing;

insert into public.developers (id, name, focus_area, description, display_rating, reviews_count)
values
  (
    'd0000001-0000-4000-8000-000000000001',
    'Constructora Andina',
    'Torres residenciales RM',
    'Desarrollo de torres y conjuntos en RM.',
    5,
    112
  ),
  (
    'd0000002-0000-4000-8000-000000000002',
    'Grupo Costanera',
    'Proyectos mixtos costa',
    'Proyectos costa y mixtos.',
    4,
    76
  ),
  (
    'd0000003-0000-4000-8000-000000000003',
    'Edifica Sur',
    'Edificios en comunas sur',
    'Enfoque en comunas sur de Santiago.',
    4,
    53
  )
on conflict (id) do nothing;
