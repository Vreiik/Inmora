export type BuildingSearchRow = {
  id: string;
  commune: string | null;
  street: string | null;
  number: string | null;
  commercial_name: string | null;
  no_commercial_name: boolean | null;
};

export function buildingDisplayName(b: BuildingSearchRow): string {
  return (
    b.commercial_name ||
    (b.no_commercial_name ? "Edificio (sin nombre)" : "Edificio")
  );
}

/** Una línea legible: comuna · calle número */
export function buildingAddressLine(b: BuildingSearchRow): string {
  const left = [b.commune, b.street].filter(Boolean).join(" · ");
  const num = b.number != null && String(b.number).trim() !== "" ? String(b.number) : "";
  if (left && num) return `${left} ${num}`;
  return left || num || "—";
}

/**
 * Texto donde buscamos: nombre comercial, comuna, calle, número y combinaciones
 * (sirve para dirección “casi exacta” escrita en un solo campo).
 */
export function buildingSearchBlob(b: BuildingSearchRow): string {
  const name = buildingDisplayName(b);
  const commune = (b.commune ?? "").trim();
  const street = (b.street ?? "").trim();
  const number = b.number != null ? String(b.number).trim() : "";
  const streetNum = [street, number].filter(Boolean).join(" ").trim();
  const full = [commune, street, number].filter(Boolean).join(" ").trim();
  return [name, commune, street, number, streetNum, full]
    .join(" ")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Todas las palabras del usuario deben aparecer en algún sitio del texto del edificio
 * (búsqueda libre: nombre, comuna, calle, número o dirección completa).
 */
export function buildingMatchesQuery(
  b: BuildingSearchRow,
  query: string,
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const blob = buildingSearchBlob(b);
  const tokens = q.split(/\s+/).filter(Boolean);
  return tokens.every((t) => blob.includes(t));
}
