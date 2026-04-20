-- Direcciones adicionales (otros frentes del mismo conjunto) y confirmaciones tipo Wikipedia.

create table if not exists public.building_extra_addresses (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  building_id uuid not null references public.buildings (id) on delete cascade,
  region_code text not null default 'RM',
  commune text not null,
  street text not null,
  number text not null,
  created_by uuid references auth.users (id),
  address_key text generated always as (
    upper(btrim(region_code)) || '|' ||
    lower(btrim(commune)) || '|' ||
    lower(btrim(street)) || '|' ||
    lower(btrim(number))
  ) stored unique
);

create index if not exists building_extra_addresses_building_id_idx
  on public.building_extra_addresses (building_id);

alter table public.building_extra_addresses enable row level security;

drop policy if exists "building_extra_addresses_select_all"
  on public.building_extra_addresses;
drop policy if exists "building_extra_addresses_insert_auth"
  on public.building_extra_addresses;
create policy "building_extra_addresses_select_all"
  on public.building_extra_addresses for select using (true);

create policy "building_extra_addresses_insert_auth"
  on public.building_extra_addresses for insert
  with check (auth.role() = 'authenticated');

create table if not exists public.building_address_confirmations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  building_id uuid not null references public.buildings (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  extra_address_id uuid references public.building_extra_addresses (id) on delete cascade
);

create unique index if not exists building_addr_conf_primary_unique
  on public.building_address_confirmations (user_id, building_id)
  where extra_address_id is null;

create unique index if not exists building_addr_conf_extra_unique
  on public.building_address_confirmations (user_id, extra_address_id)
  where extra_address_id is not null;

create index if not exists building_addr_conf_building_idx
  on public.building_address_confirmations (building_id);

alter table public.building_address_confirmations enable row level security;

drop policy if exists "building_address_confirmations_select_all"
  on public.building_address_confirmations;
drop policy if exists "building_address_confirmations_insert_own"
  on public.building_address_confirmations;
drop policy if exists "building_address_confirmations_delete_own"
  on public.building_address_confirmations;
create policy "building_address_confirmations_select_all"
  on public.building_address_confirmations for select using (true);

create policy "building_address_confirmations_insert_own"
  on public.building_address_confirmations for insert
  with check (auth.uid() = user_id);

create policy "building_address_confirmations_delete_own"
  on public.building_address_confirmations for delete
  using (auth.uid() = user_id);
