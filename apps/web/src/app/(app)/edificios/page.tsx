import Link from "next/link";
import { BuildingSearchBar } from "@/components/building-search-bar";
import {
  buildingDisplayName,
  buildingMatchesQuery,
  type BuildingSearchRow,
} from "@/lib/buildings/query";
import { createClient } from "@/lib/supabase/server";

export default async function EdificiosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; comuna?: string }>;
}) {
  const sp = await searchParams;
  const rawQ = typeof sp.q === "string" ? sp.q.trim() : "";
  const legacyComuna =
    typeof sp.comuna === "string" ? sp.comuna.trim() : "";
  const q = [legacyComuna, rawQ].filter(Boolean).join(" ").trim();
  const qLc = q.toLowerCase();

  const supabase = await createClient();
  const { data: buildings, error } = await supabase
    .from("buildings")
    .select(
      "id, commune, street, number, commercial_name, no_commercial_name",
    )
    .order("created_at", { ascending: false })
    .limit(500);

  const rawList: BuildingSearchRow[] = error ? [] : (buildings ?? []);
  const list = qLc
    ? rawList.filter((b) => buildingMatchesQuery(b, q))
    : rawList;

  const hasFilters = Boolean(q);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-semibold text-white">
        Edificios en la Región Metropolitana
      </h1>
      <p className="mt-2 text-sm text-zinc-400">
        Un solo buscador: nombre, comuna, calle, número o dirección completa.
        Sugerencias al escribir; sin mapa.
      </p>

      <BuildingSearchBar defaultQuery={q} className="mt-6" />

      {hasFilters ? (
        <div className="mt-3">
          <Link
            href="/edificios"
            className="text-sm font-medium text-[#6ee7b7] hover:underline"
          >
            Limpiar búsqueda
          </Link>
        </div>
      ) : null}

      {error ? (
        <p className="mt-6 rounded-lg border border-amber-900/60 bg-amber-950/40 px-4 py-3 text-sm text-amber-200">
          No se pudo cargar el catálogo. Detalle: {error.message}
        </p>
      ) : null}
      <div className="mt-6">
        <Link
          href="/buildings/new"
          className="inline-flex rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
        >
          Crear edificio
        </Link>
      </div>
      <ul className="mt-8 flex flex-col gap-3">
        {list.length === 0 && !error ? (
          <li className="text-sm text-zinc-400">
            {hasFilters
              ? "No hay resultados. Prueba otras palabras o abre el buscador arriba para ver sugerencias."
              : "Aún no hay edificios cargados. Crea el primero."}
          </li>
        ) : null}
        {list.map((b) => {
          const label = buildingDisplayName(b);
          return (
            <li key={b.id}>
              <Link
                href={`/buildings/${b.id}`}
                className="flex flex-col rounded-xl border border-zinc-800 bg-zinc-900/80 p-4 transition hover:border-zinc-600"
              >
                <span className="font-medium text-white">{label}</span>
                <span className="text-sm text-zinc-400">
                  {b.commune} · {b.street} {b.number}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
