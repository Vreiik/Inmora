import type { ProfileRef } from "./profileTypes";

/** IDs fijos alineados con `20260420150000_agencies_and_developers.sql` (seed). */
export const SEEDED_AGENCY_IDS = {
  horizonte: "a0000001-0000-4000-8000-000000000001",
  metroSur: "a0000002-0000-4000-8000-000000000002",
  casaLlave: "a0000003-0000-4000-8000-000000000003",
} as const;

export const SEEDED_DEVELOPER_IDS = {
  andina: "d0000001-0000-4000-8000-000000000001",
  costanera: "d0000002-0000-4000-8000-000000000002",
  edifica: "d0000003-0000-4000-8000-000000000003",
} as const;

/** Alineados con `20260420160000_seed_demo_buildings.sql`. */
export const SEEDED_BUILDING_IDS = {
  luxor: "e0000001-0000-4000-8000-000000000001",
  costanera: "e0000002-0000-4000-8000-000000000002",
  parqueArauco: "e0000003-0000-4000-8000-000000000003",
} as const;

/** Datos de ejemplo hasta conectar con Supabase. */

export const FEATURED = [
  {
    id: "1",
    name: "Edificio Luxor",
    address: "Av. Las Condes, 1234",
    commune: "Las Condes",
    rating: 5,
    reviews: 128,
    image:
      "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=640&q=80",
  },
  {
    id: "2",
    name: "Torre Costanera",
    address: "Av. Costanera Sur, 560",
    commune: "Providencia",
    rating: 5,
    reviews: 94,
    image:
      "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=640&q=80",
  },
  {
    id: "3",
    name: "Parque Arauco",
    address: "Av. Presidente Kennedy, 5413",
    commune: "Las Condes",
    rating: 5,
    reviews: 203,
    image:
      "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=640&q=80",
  },
] as const;

export type HomeFeaturedSeedItem = {
  key: string;
  buildingId: string;
  name: string;
  address: string;
  commune: string;
  rating: number;
  reviews: number;
  image: string | null;
};

const FEATURED_ID_TO_BUILDING: Record<string, keyof typeof SEEDED_BUILDING_IDS> =
  {
    "1": "luxor",
    "2": "costanera",
    "3": "parqueArauco",
  };

/** Carrusel inicial / fallback: enlaza a filas reales del seed en Supabase. */
export function homeFeaturedFromSeed(): HomeFeaturedSeedItem[] {
  return FEATURED.map((f) => {
    const seedKey = FEATURED_ID_TO_BUILDING[f.id];
    const buildingId = SEEDED_BUILDING_IDS[seedKey];
    return {
      key: `seed-${f.id}`,
      buildingId,
      name: f.name,
      address: f.address,
      commune: f.commune,
      rating: f.rating,
      reviews: f.reviews,
      image: f.image,
    };
  });
}

export const RECENT = [
  {
    id: "a",
    name: "Edificio Luxor",
    commune: "Las Condes",
    detail: "Av. Las Condes, 1234",
    rating: 5,
    reviews: 128,
  },
  {
    id: "b",
    name: "Torre Costanera",
    commune: "Providencia",
    detail: "Av. Costanera Sur, 560",
    rating: 4,
    reviews: 56,
  },
  {
    id: "c",
    name: "Parque Arauco",
    commune: "Las Condes",
    detail: "Av. Presidente Kennedy, 5413",
    rating: 5,
    reviews: 203,
  },
] as const;

export function matchesQuery(blob: string, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const norm = blob.toLowerCase().replace(/\s+/g, " ");
  const tokens = q.split(/\s+/).filter(Boolean);
  return tokens.every((t) => norm.includes(t));
}

/** Tipo de resultado en la búsqueda unificada. */
export type SearchHitKind = "building" | "agency" | "developer";

export const SEARCH_KIND_META: Record<
  SearchHitKind,
  { label: string; short: string }
> = {
  building: { label: "Edificio", short: "Edificio" },
  agency: { label: "Inmobiliaria", short: "Inmobiliaria" },
  developer: { label: "Constructora", short: "Constructora" },
};

export type SearchHit = {
  uid: string;
  kind: SearchHitKind;
  title: string;
  subtitle: string;
  rating: number;
  reviews: number;
  blob: string;
  /** Perfil enlazado en catálogo (edificio / inmobiliaria / constructora). */
  profile?: ProfileRef;
};

const MOCK_AGENCIES = [
  {
    id: "ag1",
    name: "Inmobiliaria Horizonte RM",
    area: "Las Condes · Vitacura",
    rating: 4,
    reviews: 62,
  },
  {
    id: "ag2",
    name: "Metro Sur Propiedades",
    area: "Ñuñoa · La Florida",
    rating: 5,
    reviews: 41,
  },
  {
    id: "ag3",
    name: "Casa & Llave",
    area: "Providencia · Santiago Centro",
    rating: 4,
    reviews: 88,
  },
] as const;

const MOCK_DEVELOPERS = [
  {
    id: "dv1",
    name: "Constructora Andina",
    focus: "Torres residenciales RM",
    rating: 5,
    reviews: 112,
  },
  {
    id: "dv2",
    name: "Grupo Costanera",
    focus: "Proyectos mixtos costa",
    rating: 4,
    reviews: 76,
  },
  {
    id: "dv3",
    name: "Edifica Sur",
    focus: "Edificios en comunas sur",
    rating: 4,
    reviews: 53,
  },
] as const;

/** Catálogo unificado para la pantalla de búsqueda (sin duplicar por nombre dentro de cada tipo). */
export function allSearchHits(): SearchHit[] {
  const seen = new Set<string>();
  const out: SearchHit[] = [];

  const keyFor = (kind: SearchHitKind, name: string) => `${kind}:${name.toLowerCase()}`;

  for (const f of FEATURED) {
    const key = keyFor("building", f.name);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      uid: `f-${f.id}`,
      kind: "building",
      title: f.name,
      subtitle: `${f.commune} · ${f.address}`,
      rating: f.rating,
      reviews: f.reviews,
      blob: `${f.name} ${f.address} ${f.commune} edificio`,
    });
  }
  for (const r of RECENT) {
    const key = keyFor("building", r.name);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      uid: `r-${r.id}`,
      kind: "building",
      title: r.name,
      subtitle: `${r.commune} · ${r.detail}`,
      rating: r.rating,
      reviews: r.reviews,
      blob: `${r.name} ${r.detail} ${r.commune} edificio`,
    });
  }

  for (const a of MOCK_AGENCIES) {
    const key = keyFor("agency", a.name);
    if (seen.has(key)) continue;
    seen.add(key);
    const profileId =
      a.id === "ag1"
        ? SEEDED_AGENCY_IDS.horizonte
        : a.id === "ag2"
          ? SEEDED_AGENCY_IDS.metroSur
          : a.id === "ag3"
            ? SEEDED_AGENCY_IDS.casaLlave
            : SEEDED_AGENCY_IDS.horizonte;
    out.push({
      uid: `ag-${a.id}`,
      kind: "agency",
      title: a.name,
      subtitle: a.area,
      rating: a.rating,
      reviews: a.reviews,
      blob: `${a.name} ${a.area} inmobiliaria corredor propiedades`,
      profile: { kind: "agency", id: profileId },
    });
  }

  for (const d of MOCK_DEVELOPERS) {
    const key = keyFor("developer", d.name);
    if (seen.has(key)) continue;
    seen.add(key);
    const profileId =
      d.id === "dv1"
        ? SEEDED_DEVELOPER_IDS.andina
        : d.id === "dv2"
          ? SEEDED_DEVELOPER_IDS.costanera
          : d.id === "dv3"
            ? SEEDED_DEVELOPER_IDS.edifica
            : SEEDED_DEVELOPER_IDS.andina;
    out.push({
      uid: `dv-${d.id}`,
      kind: "developer",
      title: d.name,
      subtitle: d.focus,
      rating: d.rating,
      reviews: d.reviews,
      blob: `${d.name} ${d.focus} constructora obra`,
      profile: { kind: "developer", id: profileId },
    });
  }

  return out;
}
