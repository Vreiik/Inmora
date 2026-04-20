-- Fotos colaborativas de edificios + bucket de Storage público para lectura.

create table if not exists public.building_photos (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  building_id uuid not null references public.buildings (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  storage_path text not null
);

create index if not exists building_photos_building_id_idx
  on public.building_photos (building_id);

create index if not exists building_photos_building_created_idx
  on public.building_photos (building_id, created_at desc);

alter table public.building_photos enable row level security;

drop policy if exists "building_photos_select_all" on public.building_photos;
drop policy if exists "building_photos_insert_own" on public.building_photos;
drop policy if exists "building_photos_delete_own" on public.building_photos;

create policy "building_photos_select_all"
  on public.building_photos for select using (true);

create policy "building_photos_insert_own"
  on public.building_photos for insert
  with check (auth.uid() = user_id);

create policy "building_photos_delete_own"
  on public.building_photos for delete
  using (auth.uid() = user_id);

insert into storage.buckets (id, name, public)
values ('building-photos', 'building-photos', true)
on conflict (id) do nothing;

drop policy if exists "building_photos_storage_select" on storage.objects;
drop policy if exists "building_photos_storage_insert" on storage.objects;
drop policy if exists "building_photos_storage_delete" on storage.objects;

create policy "building_photos_storage_select"
  on storage.objects for select
  using (bucket_id = 'building-photos');

create policy "building_photos_storage_insert"
  on storage.objects for insert
  with check (
    bucket_id = 'building-photos'
    and auth.role() = 'authenticated'
    and (storage.foldername (name))[1] = auth.uid()::text
  );

create policy "building_photos_storage_delete"
  on storage.objects for delete
  using (
    bucket_id = 'building-photos'
    and (storage.foldername (name))[1] = auth.uid()::text
  );
