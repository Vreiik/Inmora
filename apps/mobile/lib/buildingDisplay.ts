export type BuildingRowLite = {
  id: string;
  commune: string | null;
  street: string | null;
  number: string | null;
  commercial_name: string | null;
  no_commercial_name: boolean | null;
};

export function buildingDisplayName(b: BuildingRowLite): string {
  return (
    b.commercial_name?.trim() ||
    (b.no_commercial_name ? "Edificio (sin nombre)" : "Edificio")
  );
}

export function buildingAddressLine(b: BuildingRowLite): string {
  const left = [b.commune, b.street].filter(Boolean).join(" · ");
  const num =
    b.number != null && String(b.number).trim() !== ""
      ? String(b.number)
      : "";
  if (left && num) return `${left} ${num}`;
  return left || num || "—";
}

export function buildingSearchBlob(b: BuildingRowLite): string {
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

export function buildingMatchesQuery(b: BuildingRowLite, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const blob = buildingSearchBlob(b);
  const tokens = q.split(/\s+/).filter(Boolean);
  return tokens.every((t) => blob.includes(t));
}
