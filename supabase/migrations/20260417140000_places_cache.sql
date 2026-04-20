-- Caché de Places (Google) vía API Next: reduce llamadas repetidas y coste.
-- Solo el backend (service role) debe leer/escribir; RLS sin políticas = nadie por anon/JWT.
--
-- Qué guardar:
-- · Autocomplete: JSON reducido (place_id + textos); caduca en ~90 días.
-- · Detalle: dirección + lat/lng + nombre por place_id; pocas filas.

create table if not exists public.places_autocomplete_cache (
  query_key text primary key,
  predictions jsonb not null,
  created_at timestamptz not null default now(),
  last_hit_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '90 days')
);

create table if not exists public.places_details_cache (
  place_id text primary key,
  formatted_address text not null,
  lat double precision not null,
  lng double precision not null,
  name text,
  created_at timestamptz not null default now(),
  last_hit_at timestamptz not null default now()
);

create index if not exists places_autocomplete_cache_expires_idx
  on public.places_autocomplete_cache (expires_at);

alter table public.places_autocomplete_cache enable row level security;
alter table public.places_details_cache enable row level security;
