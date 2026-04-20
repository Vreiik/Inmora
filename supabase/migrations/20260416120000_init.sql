-- Esquema inicial: perfiles, edificios (dirección única en RM), reseñas de edificio.
-- Ejecuta esto en Supabase → SQL Editor, o con Supabase CLI: supabase db push

create extension if not exists "pgcrypto";

-- Perfil público ligado a auth.users
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  avatar_url text,
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_all" on public.profiles;
drop policy if exists "profiles_insert_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_select_all" on public.profiles for select using (true);
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create table if not exists public.buildings (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  created_by uuid references auth.users (id),
  region_code text not null default 'RM',
  commune text not null,
  street text not null,
  number text not null,
  commercial_name text,
  no_commercial_name boolean not null default false,
  cover_image_url text,
  use_placeholder_cover boolean not null default true,
  address_key text generated always as (
    upper(btrim(region_code)) || '|' ||
    lower(btrim(commune)) || '|' ||
    lower(btrim(street)) || '|' ||
    lower(btrim(number))
  ) stored unique
);

alter table public.buildings enable row level security;

drop policy if exists "buildings_select_all" on public.buildings;
drop policy if exists "buildings_insert_auth" on public.buildings;
drop policy if exists "buildings_update_owner" on public.buildings;
create policy "buildings_select_all" on public.buildings for select using (true);
create policy "buildings_insert_auth" on public.buildings for insert
  with check (auth.role() = 'authenticated');
create policy "buildings_update_owner" on public.buildings for update
  using (auth.uid() = created_by);

create table if not exists public.building_reviews (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  building_id uuid not null references public.buildings (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  rating integer not null check (rating >= 1 and rating <= 5),
  body text not null
);

create unique index if not exists building_reviews_one_per_user
  on public.building_reviews (building_id, user_id);

alter table public.building_reviews enable row level security;

drop policy if exists "building_reviews_select_all" on public.building_reviews;
drop policy if exists "building_reviews_insert_own" on public.building_reviews;
drop policy if exists "building_reviews_update_own" on public.building_reviews;
drop policy if exists "building_reviews_delete_own" on public.building_reviews;
create policy "building_reviews_select_all" on public.building_reviews for select using (true);
create policy "building_reviews_insert_own" on public.building_reviews for insert
  with check (auth.uid() = user_id);
create policy "building_reviews_update_own" on public.building_reviews for update
  using (auth.uid() = user_id);
create policy "building_reviews_delete_own" on public.building_reviews for delete
  using (auth.uid() = user_id);
