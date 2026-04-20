"use client";

import { useRouter } from "next/navigation";
import {
  FormEvent,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

type BuildingSuggestion = { id: string; title: string; subtitle: string };

type PlacePrediction = {
  place_id: string;
  description: string;
  main_text: string;
  secondary_text: string;
};

/** Fila del listado: edificio en Supabase o dirección (Google Places). */
type SearchRow =
  | {
      kind: "place";
      key: string;
      placeId: string;
      title: string;
      subtitle: string;
      fillText: string;
    }
  | {
      kind: "building";
      key: string;
      buildingId: string;
      title: string;
      subtitle: string;
    };

const QUICK_FILLS: { label: string; value: string }[] = [
  { label: "Las Condes + calle", value: "Las Condes Apoquindo" },
  { label: "Solo comuna", value: "Providencia" },
  { label: "Nombre + zona", value: "Torre Las Condes" },
  { label: "Dirección tipo", value: "Av. Apoquindo 3000" },
];

function useDebouncedValue<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
}

type BuildingSearchBarProps = {
  /** Valor inicial desde la URL (p. ej. `/edificios?q=…`). */
  defaultQuery?: string;
  className?: string;
};

export function BuildingSearchBar({
  defaultQuery = "",
  className = "",
}: BuildingSearchBarProps) {
  const router = useRouter();
  const listId = useId();
  const helpId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const [query, setQuery] = useState(defaultQuery);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<SearchRow[]>([]);
  const [active, setActive] = useState(-1);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [sessionHint, setSessionHint] = useState<string | null>(null);

  const debouncedQuery = useDebouncedValue(query.trim(), 280);

  useEffect(() => {
    setQuery(defaultQuery);
  }, [defaultQuery]);

  const loadSuggestions = useCallback(async (q: string) => {
    setLoading(true);
    setFetchError(null);
    setSessionHint(null);
    setActive(-1);

    const wantPlaces = q.length >= 3;

    const buildingsReq = fetch(
      `/api/buildings/suggest?q=${encodeURIComponent(q)}`,
      { credentials: "same-origin" },
    );

    const placesReq = wantPlaces
      ? fetch(`/api/places/autocomplete?q=${encodeURIComponent(q)}`, {
          credentials: "same-origin",
        })
      : Promise.resolve(
          new Response(JSON.stringify({ predictions: [] }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }),
        );

    try {
      const [bRes, pRes] = await Promise.all([buildingsReq, placesReq]);

      const placeRows: SearchRow[] = [];
      if (pRes.ok) {
        const pData = (await pRes.json()) as {
          predictions?: PlacePrediction[];
        };
        for (const pr of (pData.predictions ?? []).slice(0, 6)) {
          placeRows.push({
            kind: "place",
            key: `p-${pr.place_id}`,
            placeId: pr.place_id,
            title: pr.main_text || pr.description,
            subtitle: pr.secondary_text
              ? `${pr.secondary_text} · Google`
              : "Dirección · Google",
            fillText: pr.description,
          });
        }
      }

      const buildingRows: SearchRow[] = [];
      let buildingsErr: string | null = null;

      if (bRes.status === 401) {
        setSessionHint(
          "Inicia sesión para ver edificios del catálogo en sugerencias.",
        );
      } else if (!bRes.ok) {
        const body = (await bRes.json().catch(() => null)) as {
          error?: string;
        } | null;
        buildingsErr = body?.error ?? "No se pudieron cargar edificios.";
      } else {
        const bData = (await bRes.json()) as {
          suggestions?: BuildingSuggestion[];
        };
        for (const s of (bData.suggestions ?? []).slice(0, 10)) {
          buildingRows.push({
            kind: "building",
            key: `b-${s.id}`,
            buildingId: s.id,
            title: s.title,
            subtitle: s.subtitle,
          });
        }
      }

      const merged = [...placeRows, ...buildingRows].slice(0, 14);
      setRows(merged);

      if (buildingsErr && merged.length === 0) {
        setFetchError(buildingsErr);
      } else if (buildingsErr && merged.length > 0) {
        setFetchError(null);
      }
    } catch {
      setRows([]);
      setFetchError("Error de red al buscar.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    void loadSuggestions(debouncedQuery);
  }, [debouncedQuery, open, loadSuggestions]);

  useEffect(() => {
    function onDocMouseDown(ev: MouseEvent) {
      const el = wrapRef.current;
      if (!el?.contains(ev.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDocMouseDown);
    return () => document.removeEventListener("mousedown", onDocMouseDown);
  }, []);

  function goCatalog(text: string) {
    const t = text.trim();
    const qs = t ? `?q=${encodeURIComponent(t)}` : "";
    router.push(`/edificios${qs}`);
    setOpen(false);
  }

  function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    const pick = active >= 0 ? rows[active] : null;
    if (pick?.kind === "building") {
      router.push(`/buildings/${pick.buildingId}`);
      setOpen(false);
      return;
    }
    if (pick?.kind === "place") {
      setQuery(pick.fillText);
      goCatalog(pick.fillText);
      return;
    }
    goCatalog(query);
  }

  function applyQuickFill(value: string) {
    setQuery(value);
    setActive(-1);
    setOpen(true);
    void loadSuggestions(value.trim());
    inputRef.current?.focus();
  }

  const showPanel =
    open &&
    (loading ||
      rows.length > 0 ||
      Boolean(fetchError) ||
      Boolean(sessionHint));

  return (
    <div className={`relative ${className}`}>
      <form onSubmit={onSubmit} className="relative">
        <div
          ref={wrapRef}
          className={`flex items-center gap-3 rounded-full border bg-[#0c0f0d] px-4 py-3.5 transition ${
            open
              ? "border-[#6ee7b7]/50 ring-1 ring-[#6ee7b7]/25"
              : "border-zinc-700"
          }`}
        >
          <span className="shrink-0 text-[#6ee7b7]" aria-hidden>
            🔍
          </span>
          <input
            ref={inputRef}
            type="search"
            name="q"
            value={query}
            onChange={(ev) => {
              setQuery(ev.target.value);
              setActive(-1);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={(ev) => {
              if (!open && (ev.key === "ArrowDown" || ev.key === "ArrowUp")) {
                setOpen(true);
                return;
              }
              if (!showPanel) return;
              if (ev.key === "Escape") {
                setOpen(false);
                return;
              }
              if (ev.key === "ArrowDown") {
                ev.preventDefault();
                setActive((i) => (i < rows.length - 1 ? i + 1 : i));
              }
              if (ev.key === "ArrowUp") {
                ev.preventDefault();
                setActive((i) => (i > 0 ? i - 1 : -1));
              }
            }}
            autoComplete="off"
            aria-expanded={open}
            aria-controls={listId}
            aria-describedby={helpId}
            placeholder="Nombre del edificio, comuna, calle o dirección completa…"
            className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
          />
          <button
            type="submit"
            className="shrink-0 rounded-full border border-[#6ee7b7]/40 bg-zinc-800 px-4 py-1.5 text-xs font-semibold text-[#6ee7b7] transition hover:bg-zinc-700"
          >
            Buscar
          </button>
        </div>

        {showPanel ? (
          <ul
            id={listId}
            role="listbox"
            className="absolute left-0 right-0 top-[calc(100%+6px)] z-20 max-h-72 overflow-auto rounded-2xl border border-zinc-700 bg-zinc-900 py-1 shadow-xl"
          >
            {fetchError ? (
              <li className="px-4 py-3 text-sm text-amber-200">{fetchError}</li>
            ) : null}
            {sessionHint && !fetchError ? (
              <li className="border-b border-zinc-800 px-4 py-2 text-xs text-zinc-400">
                {sessionHint}
              </li>
            ) : null}
            {loading && !fetchError ? (
              <li className="px-4 py-3 text-sm text-zinc-500">Buscando…</li>
            ) : null}
            {!loading &&
              !fetchError &&
              rows.map((r, idx) => (
                <li key={r.key} role="none">
                  <button
                    type="button"
                    role="option"
                    aria-selected={idx === active}
                    className={`flex w-full flex-col gap-0.5 px-4 py-3 text-left text-sm transition ${
                      idx === active ? "bg-zinc-800" : "hover:bg-zinc-800/70"
                    }`}
                    onMouseEnter={() => setActive(idx)}
                    onMouseDown={(ev) => ev.preventDefault()}
                    onClick={() => {
                      if (r.kind === "building") {
                        router.push(`/buildings/${r.buildingId}`);
                        setOpen(false);
                        return;
                      }
                      setQuery(r.fillText);
                      goCatalog(r.fillText);
                    }}
                  >
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-[#6ee7b7]/80">
                      {r.kind === "place" ? "Dirección" : "Edificio"}
                    </span>
                    <span className="font-semibold text-white">{r.title}</span>
                    <span className="text-xs text-zinc-500">{r.subtitle}</span>
                  </button>
                </li>
              ))}
            {!loading && !fetchError && rows.length === 0 ? (
              <li className="px-4 py-3 text-sm text-zinc-500">
                {query.trim().length >= 3
                  ? "Sin sugerencias de dirección ni edificios. Prueba otras palabras."
                  : query.trim()
                    ? "Sin coincidencias en el catálogo. Escribe 3+ letras para sugerencias de dirección (Google) o inicia sesión para ver edificios."
                    : "Escribe para filtrar el catálogo o elige una idea abajo."}
              </li>
            ) : null}
          </ul>
        ) : null}
      </form>

      <p id={helpId} className="mt-2 text-xs leading-relaxed text-zinc-500">
        Un solo campo:{" "}
        <span className="text-zinc-400">edificios del catálogo</span> (con
        sesión) y{" "}
        <span className="text-zinc-400">direcciones</span> vía Google a partir
        de 3 letras. Al elegir una dirección se abre el listado filtrado con ese
        texto; una ficha de edificio abre su página.
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        <span className="w-full text-[11px] font-semibold uppercase tracking-wide text-zinc-600">
          Rellenar ayuda
        </span>
        {QUICK_FILLS.map((chip) => (
          <button
            key={chip.label}
            type="button"
            onClick={() => applyQuickFill(chip.value)}
            className="rounded-full border border-zinc-700 bg-zinc-900/80 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-[#6ee7b7]/35 hover:text-white"
          >
            {chip.label}
            <span className="ml-1 text-zinc-600">→</span>
            <span className="ml-1 font-mono text-[10px] text-[#6ee7b7]/90">
              {chip.value}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
