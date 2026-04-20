/** Referencia estable al perfil de catálogo (edificio, inmobiliaria o constructora). */
export type ProfileRef =
  | { kind: "building"; id: string }
  | { kind: "agency"; id: string }
  | { kind: "developer"; id: string };
