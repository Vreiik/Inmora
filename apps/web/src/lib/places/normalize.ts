/** Clave estable para caché de autocomplete (misma búsqueda → mismo bucket). */
export function normalizePlacesQueryKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .slice(0, 200);
}
