-- Edificios de demostración (mismos nombres/direcciones que la app en «Valoraciones destacadas»).
-- IDs fijos: la app abre la ficha con estos UUID.
-- Un INSERT por fila: si una dirección ya existía, las demás se insertan igual.

insert into public.buildings (
  id,
  region_code,
  commune,
  street,
  number,
  commercial_name,
  no_commercial_name,
  use_placeholder_cover
)
values (
  'e0000001-0000-4000-8000-000000000001',
  'RM',
  'Las Condes',
  'Av. Las Condes',
  '1234',
  'Edificio Luxor',
  false,
  true
)
on conflict (id) do nothing;

insert into public.buildings (
  id,
  region_code,
  commune,
  street,
  number,
  commercial_name,
  no_commercial_name,
  use_placeholder_cover
)
values (
  'e0000002-0000-4000-8000-000000000002',
  'RM',
  'Providencia',
  'Av. Costanera Sur',
  '560',
  'Torre Costanera',
  false,
  true
)
on conflict (id) do nothing;

insert into public.buildings (
  id,
  region_code,
  commune,
  street,
  number,
  commercial_name,
  no_commercial_name,
  use_placeholder_cover
)
values (
  'e0000003-0000-4000-8000-000000000003',
  'RM',
  'Las Condes',
  'Av. Presidente Kennedy',
  '5413',
  'Parque Arauco',
  false,
  true
)
on conflict (id) do nothing;
