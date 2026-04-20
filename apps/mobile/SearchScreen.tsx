import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import {
  ActivityIndicator,
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  SectionList,
  StatusBar as RNStatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  fetchPlaceDetails,
  fetchPlacePredictions,
  placesApiConfigured,
  type PlaceDetails,
  type PlacePrediction,
} from "./lib/placesApi";
import {
  buildingAddressLine,
  buildingDisplayName,
  buildingSearchBlob,
} from "./lib/buildingDisplay";
import { supabase } from "./lib/supabase";
import {
  SEARCH_KIND_META,
  allSearchHits,
  matchesQuery,
  type SearchHit,
  type SearchHitKind,
} from "./mockBuildings";
import { StarRow } from "./components/StarRow";
import {
  createSearchStyles,
  type SearchScreenStyles,
} from "./searchScreenStyles";
import type { ThemeColors } from "./theme";
import type { ProfileRef } from "./profileTypes";
import { useTheme } from "./ThemeContext";

export type SearchNavigationSeed = {
  /** Cambia en cada navegación para volver a aplicar la misma query si hace falta. */
  nonce: number;
  query: string;
};

type SearchScreenProps = {
  /** No persiste búsquedas recientes ni mezcla historial con una sesión real. */
  isGuest?: boolean;
  onClose: () => void;
  /** Si la pantalla está visible (para foco del teclado con transición). */
  isActive: boolean;
  /** Rellena la búsqueda al abrir desde favoritos, reseñas, etc. */
  navigationSeed?: SearchNavigationSeed | null;
  onNavigationSeedConsumed?: () => void;
  /** Abre el perfil de catálogo (edificio, inmobiliaria o constructora). */
  onOpenProfile?: (ref: ProfileRef) => void;
};

const CATALOG = allSearchHits();

const KIND_ORDER: SearchHitKind[] = ["building", "agency", "developer"];

const KIND_ICONS: Record<
  SearchHitKind,
  keyof typeof Ionicons.glyphMap
> = {
  building: "business-outline",
  agency: "briefcase-outline",
  developer: "hammer-outline",
};

/** Textos cortos para el estado vacío (sin bloque “Prueba con” en el encabezado). */
const EXAMPLE_SEARCHES: { label: string; value: string }[] = [
  { label: "Las Condes + calle", value: "Las Condes Apoquindo" },
  { label: "Solo comuna", value: "Providencia" },
  { label: "Torre + zona", value: "Torre Las Condes" },
  { label: "Dirección", value: "Av. Apoquindo 3000" },
];

const RECENT_STORAGE_KEY = "@alc/search_recent_queries";
const MAX_RECENT = 8;
const CATALOG_DEBOUNCE_MS = 220;

function useDebouncedValue<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
}

function mergeRecent(prev: string[], q: string): string[] {
  const t = q.trim();
  if (t.length < 2) return prev;
  const lower = t.toLowerCase();
  const filtered = prev.filter((x) => x.toLowerCase() !== lower);
  return [t, ...filtered].slice(0, MAX_RECENT);
}

function agencySearchBlob(row: {
  name: string;
  coverage_area: string;
  description: string | null;
}) {
  return [row.name, row.coverage_area, row.description ?? "", "inmobiliaria"]
    .join(" ")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function developerSearchBlob(row: {
  name: string;
  focus_area: string;
  description: string | null;
}) {
  return [row.name, row.focus_area, row.description ?? "", "constructora"]
    .join(" ")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

type PlacesItem = {
  rowKind: "place";
  key: string;
  prediction: PlacePrediction;
};

type CatalogItem = {
  rowKind: "hit";
  key: string;
  hit: SearchHit;
};

type SearchListItem = PlacesItem | CatalogItem;

type SearchSection = {
  key: "places" | "catalog";
  title: string;
  data: SearchListItem[];
};

type KindScope = "all" | "subset";

export function SearchScreen({
  isGuest = false,
  onClose,
  isActive,
  navigationSeed,
  onNavigationSeedConsumed,
  onOpenProfile,
}: SearchScreenProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createSearchStyles(colors), [colors]);
  const inputRef = useRef<TextInput>(null);
  const placesAbortRef = useRef<AbortController | null>(null);
  const [query, setQuery] = useState("");
  const debouncedCatalogQuery = useDebouncedValue(
    query.trim(),
    CATALOG_DEBOUNCE_MS,
  );
  const [placePredictions, setPlacePredictions] = useState<PlacePrediction[]>(
    [],
  );
  const [placesLoading, setPlacesLoading] = useState(false);
  const [resolvedPlace, setResolvedPlace] = useState<PlaceDetails | null>(null);
  const [detailLoadingId, setDetailLoadingId] = useState<string | null>(null);
  const [kindScope, setKindScope] = useState<KindScope>("all");
  const [kindOn, setKindOn] = useState<Record<SearchHitKind, boolean>>({
    building: true,
    agency: false,
    developer: false,
  });
  const [recentQueries, setRecentQueries] = useState<string[]>([]);
  const [remoteBuildingHits, setRemoteBuildingHits] = useState<SearchHit[]>(
    [],
  );
  const [remoteAgencyHits, setRemoteAgencyHits] = useState<SearchHit[]>([]);
  const [remoteDeveloperHits, setRemoteDeveloperHits] = useState<SearchHit[]>(
    [],
  );

  const activeKinds = useMemo(() => {
    if (kindScope === "all") return [...KIND_ORDER];
    return KIND_ORDER.filter((k) => kindOn[k]);
  }, [kindScope, kindOn]);
  const hasAnyKind = activeKinds.length > 0;

  const pressTodos = useCallback(() => {
    setKindScope("all");
  }, []);

  const pressKindChip = useCallback(
    (k: SearchHitKind) => {
      if (kindScope === "all") {
        setKindScope("subset");
        setKindOn({
          building: k === "building",
          agency: k === "agency",
          developer: k === "developer",
        });
        return;
      }
      const next = { ...kindOn, [k]: !kindOn[k] };
      const n = KIND_ORDER.filter((x) => next[x]).length;
      if (n === 0) return;
      if (n === KIND_ORDER.length) {
        setKindScope("all");
        setKindOn({ building: true, agency: false, developer: false });
        return;
      }
      setKindOn(next);
    },
    [kindScope, kindOn],
  );

  const persistRecent = useCallback(
    async (next: string[]) => {
      if (isGuest) return;
      try {
        await AsyncStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
    },
    [isGuest],
  );

  const pushRecentQuery = useCallback(
    (q: string) => {
      setRecentQueries((prev) => {
        const next = mergeRecent(prev, q);
        void persistRecent(next);
        return next;
      });
    },
    [persistRecent],
  );

  useEffect(() => {
    if (!supabase) {
      setRemoteBuildingHits([]);
      setRemoteAgencyHits([]);
      setRemoteDeveloperHits([]);
      return;
    }
    let cancelled = false;
    (async () => {
      const { data: buildings, error: be } = await supabase
        .from("buildings")
        .select(
          "id, commune, street, number, commercial_name, no_commercial_name",
        )
        .limit(500);
      const { data: agencies, error: ae } = await supabase
        .from("agencies")
        .select(
          "id, name, coverage_area, description, display_rating, reviews_count",
        )
        .limit(200);
      const { data: developers, error: de } = await supabase
        .from("developers")
        .select(
          "id, name, focus_area, description, display_rating, reviews_count",
        )
        .limit(200);

      if (cancelled) return;

      if (!be && buildings?.length) {
        const { data: revs } = await supabase
          .from("building_reviews")
          .select("building_id, rating");
        const agg = new Map<string, { sum: number; n: number }>();
        for (const r of revs ?? []) {
          const bid = r.building_id as string;
          const cur = agg.get(bid) ?? { sum: 0, n: 0 };
          cur.sum += Number(r.rating);
          cur.n += 1;
          agg.set(bid, cur);
        }
        const hits: SearchHit[] = buildings.map((b) => {
          const a = agg.get(b.id);
          const avg = a && a.n > 0 ? a.sum / a.n : 0;
          const row = {
            id: b.id,
            commune: b.commune,
            street: b.street,
            number: b.number,
            commercial_name: b.commercial_name,
            no_commercial_name: b.no_commercial_name,
          };
          return {
            uid: `db-${b.id}`,
            kind: "building" as const,
            title: buildingDisplayName(row),
            subtitle: buildingAddressLine(row),
            rating: Math.round(avg),
            reviews: a?.n ?? 0,
            blob: buildingSearchBlob(row),
            profile: { kind: "building" as const, id: b.id },
          };
        });
        if (!cancelled) setRemoteBuildingHits(hits);
      } else if (!cancelled) {
        setRemoteBuildingHits([]);
      }

      if (!ae && agencies?.length) {
        const ah: SearchHit[] = agencies.map((row) => ({
          uid: `db-agency-${row.id}`,
          kind: "agency" as const,
          title: row.name,
          subtitle: row.coverage_area,
          rating: Math.min(5, Math.max(0, row.display_rating ?? 0)),
          reviews: row.reviews_count ?? 0,
          blob: agencySearchBlob(row),
          profile: { kind: "agency" as const, id: row.id },
        }));
        if (!cancelled) setRemoteAgencyHits(ah);
      } else if (!cancelled) {
        setRemoteAgencyHits([]);
      }

      if (!de && developers?.length) {
        const dh: SearchHit[] = developers.map((row) => ({
          uid: `db-dev-${row.id}`,
          kind: "developer" as const,
          title: row.name,
          subtitle: row.focus_area,
          rating: Math.min(5, Math.max(0, row.display_rating ?? 0)),
          reviews: row.reviews_count ?? 0,
          blob: developerSearchBlob(row),
          profile: { kind: "developer" as const, id: row.id },
        }));
        if (!cancelled) setRemoteDeveloperHits(dh);
      } else if (!cancelled) {
        setRemoteDeveloperHits([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (isGuest) {
      setRecentQueries([]);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(RECENT_STORAGE_KEY);
        if (cancelled || !raw) return;
        const parsed = JSON.parse(raw) as unknown;
        if (!Array.isArray(parsed)) return;
        const strings = parsed.filter((x): x is string => typeof x === "string");
        if (!cancelled) setRecentQueries(strings.slice(0, MAX_RECENT));
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isGuest]);

  const topInset =
    Platform.OS === "android"
      ? (RNStatusBar.currentHeight ?? 0) + 8
      : 52;

  useEffect(() => {
    if (isActive) {
      const t = setTimeout(() => inputRef.current?.focus(), 320);
      return () => clearTimeout(t);
    }
    inputRef.current?.blur();
  }, [isActive]);

  useEffect(() => {
    if (!isActive || !navigationSeed) return;
    const q = navigationSeed.query.trim();
    if (q) {
      setQuery(q);
      setResolvedPlace(null);
    }
    onNavigationSeedConsumed?.();
  }, [
    isActive,
    navigationSeed?.nonce,
    navigationSeed?.query,
    onNavigationSeedConsumed,
  ]);

  useEffect(() => {
    const q = query.trim();
    if (!placesApiConfigured() || q.length < 3) {
      placesAbortRef.current?.abort();
      setPlacePredictions([]);
      setPlacesLoading(false);
      return;
    }

    setPlacesLoading(true);
    const timer = setTimeout(async () => {
      placesAbortRef.current?.abort();
      const ac = new AbortController();
      placesAbortRef.current = ac;
      try {
        const preds = await fetchPlacePredictions(q, ac.signal);
        if (!ac.signal.aborted) {
          setPlacePredictions(preds);
        }
      } catch {
        if (!ac.signal.aborted) {
          setPlacePredictions([]);
        }
      } finally {
        if (!ac.signal.aborted) {
          setPlacesLoading(false);
        }
      }
    }, 420);

    return () => {
      clearTimeout(timer);
    };
  }, [query]);

  const catalogResults = useMemo(() => {
    const live = query.trim();
    if (!live || !hasAnyKind) return [];
    const d = debouncedCatalogQuery;
    /** Si el debounce va atrasado tras borrar, no mostrar coincidencias del texto largo anterior. */
    const q = d.length > live.length ? live : d;
    if (!q) return [];
    const kindSet = new Set(activeKinds);
    const includeMockBuildings =
      !supabase || remoteBuildingHits.length === 0;
    const includeMockAgencies =
      !supabase || remoteAgencyHits.length === 0;
    const includeMockDevelopers =
      !supabase || remoteDeveloperHits.length === 0;
    const mockFiltered = CATALOG.filter((h) => {
      if (h.kind === "building" && !includeMockBuildings) return false;
      if (h.kind === "agency" && !includeMockAgencies) return false;
      if (h.kind === "developer" && !includeMockDevelopers) return false;
      return kindSet.has(h.kind) && matchesQuery(h.blob, q);
    });
    const remoteOk = kindSet.has("building")
      ? remoteBuildingHits.filter((h) => matchesQuery(h.blob, q))
      : [];
    const remoteAgencyOk = kindSet.has("agency")
      ? remoteAgencyHits.filter((h) => matchesQuery(h.blob, q))
      : [];
    const remoteDeveloperOk = kindSet.has("developer")
      ? remoteDeveloperHits.filter((h) => matchesQuery(h.blob, q))
      : [];
    return [
      ...remoteOk,
      ...remoteAgencyOk,
      ...remoteDeveloperOk,
      ...mockFiltered,
    ];
  }, [
    query,
    debouncedCatalogQuery,
    activeKinds,
    hasAnyKind,
    remoteBuildingHits,
    remoteAgencyHits,
    remoteDeveloperHits,
  ]);

  const showPlacesBlock = placesApiConfigured() && query.trim().length >= 3;

  const sections = useMemo((): SearchSection[] => {
    const out: SearchSection[] = [];
    if (showPlacesBlock) {
      out.push({
        key: "places",
        title: "Direcciones",
        data: placePredictions.map((p) => ({
          rowKind: "place" as const,
          key: `place:${p.place_id}`,
          prediction: p,
        })),
      });
    }
    if (hasAnyKind && query.trim()) {
      out.push({
        key: "catalog",
        title: "Catálogo",
        data: catalogResults.map((h) => ({
          rowKind: "hit" as const,
          key: `hit:${h.uid}`,
          hit: h,
        })),
      });
    }
    return out;
  }, [
    showPlacesBlock,
    placePredictions,
    hasAnyKind,
    query,
    catalogResults,
  ]);

  const totalRows = useMemo(
    () => sections.reduce((n, s) => n + s.data.length, 0),
    [sections],
  );

  const handleClose = useCallback(() => {
    const q = query.trim();
    if (q.length >= 2) pushRecentQuery(q);
    onClose();
  }, [query, onClose, pushRecentQuery]);

  useEffect(() => {
    if (!isActive || Platform.OS !== "android") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      handleClose();
      return true;
    });
    return () => sub.remove();
  }, [isActive, handleClose]);

  const applyQuery = useCallback(
    (value: string) => {
      setQuery(value);
      setPlacePredictions([]);
      setResolvedPlace(null);
      placesAbortRef.current?.abort();
      if (value.trim().length >= 2) pushRecentQuery(value.trim());
    },
    [pushRecentQuery],
  );

  const scrollListHeader = useMemo(
    () => (
      <View style={styles.scrollHeaderWrap}>
        <Text style={styles.filterTitle}>Buscar en</Text>
        <View style={styles.filterPanel}>
          <TouchableOpacity
            style={[
              styles.filterTodosBtn,
              kindScope === "all" ? styles.filterChipOn : null,
            ]}
            onPress={pressTodos}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityState={{ selected: kindScope === "all" }}
            accessibilityLabel="Buscar en todos los tipos"
          >
            <Text
              style={[
                styles.filterTodosBtnText,
                kindScope === "all" ? styles.filterChipTextOn : null,
              ]}
            >
              Todos
            </Text>
            <Text
              style={[
                styles.filterTodosSub,
                kindScope === "all" ? styles.filterTodosSubOn : null,
              ]}
            >
              Edificios, inmobiliarias y constructoras
            </Text>
          </TouchableOpacity>
          <View style={styles.filterKindsRow}>
            {KIND_ORDER.map((k) => {
              const on = kindScope === "subset" && kindOn[k];
              return (
                <TouchableOpacity
                  key={k}
                  style={[
                    styles.filterKindBtn,
                    on ? styles.filterChipOn : null,
                  ]}
                  onPress={() => pressKindChip(k)}
                  activeOpacity={0.85}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={`${SEARCH_KIND_META[k].label}: ${on ? "activo" : "inactivo"}`}
                >
                  <Text
                    style={[
                      styles.filterKindBtnText,
                      on ? styles.filterChipTextOn : null,
                    ]}
                    numberOfLines={2}
                  >
                    {SEARCH_KIND_META[k].short}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <Text style={styles.searchHint} accessibilityRole="text">
          «Todos» busca en los tres tipos. Si eliges uno o dos, puedes combinarlos;
          al activar los tres a la vez vuelves a «Todos».
          {placesApiConfigured()
            ? " Con 3 letras o más se consultan direcciones (Google) vía la web."
            : ""}{" "}
          El catálogo se actualiza al dejar de escribir un instante.
          {isGuest
            ? " Modo invitado: no se guardan búsquedas recientes en el dispositivo."
            : ""}
        </Text>

        {recentQueries.length > 0 ? (
          <>
            <Text style={styles.quickSectionTitle}>Recientes</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.recentChipsScroll}
              keyboardShouldPersistTaps="handled"
            >
              {recentQueries.map((rq) => (
                <TouchableOpacity
                  key={rq}
                  style={styles.recentChip}
                  onPress={() => {
                    setQuery(rq);
                    setResolvedPlace(null);
                  }}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel={`Buscar de nuevo: ${rq}`}
                >
                  <Text style={styles.recentChipText} numberOfLines={1}>
                    {rq}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </>
        ) : null}

        {resolvedPlace ? (
          <View style={styles.resolvedCard}>
            <Text style={styles.resolvedLabel}>Ubicación elegida</Text>
            <Text style={styles.resolvedAddr}>
              {resolvedPlace.formatted_address}
            </Text>
            <Text style={styles.resolvedMeta}>
              {resolvedPlace.lat.toFixed(5)}, {resolvedPlace.lng.toFixed(5)}
            </Text>
          </View>
        ) : null}
      </View>
    ),
    [
      kindScope,
      kindOn,
      pressTodos,
      pressKindChip,
      recentQueries,
      resolvedPlace,
      styles,
      isGuest,
    ],
  );

  const renderSectionHeader = useCallback(
    ({ section }: { section: SearchSection }) => (
      <View style={styles.sectionHeaderWrap}>
        <Text style={styles.sectionTitle}>{section.title}</Text>
        {section.key === "places" && placesLoading ? (
          <View style={styles.placesLoadingRow}>
            <ActivityIndicator size="small" color={colors.accent} />
            <Text style={styles.placesMuted}> Buscando direcciones…</Text>
          </View>
        ) : null}
      </View>
    ),
    [placesLoading, styles, colors],
  );

  const renderItem = useCallback(
    ({ item }: { item: SearchListItem }) => {
      if (item.rowKind === "place") {
        const p = item.prediction;
        return (
          <TouchableOpacity
            style={styles.placeRow}
            onPress={async () => {
              setDetailLoadingId(p.place_id);
              try {
                const d = await fetchPlaceDetails(p.place_id);
                if (d) {
                  setResolvedPlace(d);
                  pushRecentQuery(p.description);
                }
              } finally {
                setDetailLoadingId(null);
              }
            }}
            activeOpacity={0.8}
            disabled={detailLoadingId !== null}
            accessibilityRole="button"
            accessibilityLabel={p.description}
          >
            <View style={styles.placeIconWrap}>
              <Ionicons name="earth-outline" size={20} color={colors.muted} />
            </View>
            <View style={styles.placeBody}>
              <Text style={styles.placeMain} numberOfLines={2}>
                {p.main_text}
              </Text>
              {p.secondary_text ? (
                <Text style={styles.placeSecondary} numberOfLines={2}>
                  {p.secondary_text}
                </Text>
              ) : null}
            </View>
            {detailLoadingId === p.place_id ? (
              <ActivityIndicator size="small" color={colors.muted} />
            ) : null}
          </TouchableOpacity>
        );
      }
      const h = item.hit;
      const openDetail =
        h.profile && onOpenProfile
          ? () => onOpenProfile(h.profile!)
          : undefined;
      return (
        <ResultRow
          item={h}
          colors={colors}
          styles={styles}
          onPress={openDetail}
        />
      );
    },
    [detailLoadingId, pushRecentQuery, colors, styles, onOpenProfile],
  );

  const listEmpty = useMemo(() => {
    if (!hasAnyKind) {
      return (
        <Text style={styles.empty}>
          Elige al menos un tipo en «Buscar en» o pulsa «Todos».
        </Text>
      );
    }
    const qLive = query.trim();
    if (!qLive) {
      return (
        <View style={styles.emptyWrap}>
          <Text style={styles.empty}>
            Escribe en la barra fija para ver direcciones (si están activas) y el
            catálogo.
            {recentQueries.length > 0
              ? " Tus búsquedas recientes están más abajo: desplázate para verlas."
              : ""}
          </Text>
          <Text style={styles.emptyExamplesLabel}>Ejemplos</Text>
          <View style={styles.emptyExamplesGrid}>
            {EXAMPLE_SEARCHES.map((ex) => (
              <TouchableOpacity
                key={ex.value}
                style={styles.examplePill}
                onPress={() => applyQuery(ex.value)}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel={`Buscar ejemplo: ${ex.label}`}
              >
                <Text style={styles.examplePillText} numberOfLines={2}>
                  {ex.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      );
    }
    const catalogPending =
      qLive.length > 0 && debouncedCatalogQuery.length < qLive.length;
    if (placesLoading || catalogPending) {
      return (
        <Text style={styles.empty}>
          Actualizando resultados del catálogo…
        </Text>
      );
    }
    return (
      <Text style={styles.empty}>
        Nada coincide con tu búsqueda y filtros. Prueba otras palabras o amplía
        los tipos en «Buscar en» (desplázate hacia arriba en esta lista).
      </Text>
    );
  }, [
    hasAnyKind,
    query,
    debouncedCatalogQuery,
    placesLoading,
    recentQueries.length,
    applyQuery,
    styles,
  ]);

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View
        style={[
          styles.fixedHeader,
          { paddingTop: topInset },
          Platform.OS === "android" ? styles.fixedHeaderAndroid : null,
        ]}
      >
        <View style={styles.searchRow}>
          <TouchableOpacity
            style={styles.backInSearch}
            onPress={handleClose}
            activeOpacity={0.65}
            accessibilityRole="button"
            accessibilityLabel="Volver al inicio"
            hitSlop={{ top: 12, bottom: 12, left: 8, right: 4 }}
          >
            <Ionicons name="chevron-back" size={26} color={colors.text} />
          </TouchableOpacity>
          <View style={styles.searchInnerDivider} />
          <TextInput
            ref={inputRef}
            value={query}
            onChangeText={setQuery}
            placeholder="Nombre, comuna, calle…"
            placeholderTextColor={colors.muted}
            style={styles.searchInput}
            returnKeyType="search"
            editable={isActive}
          />
          {query.length > 0 ? (
            <TouchableOpacity
              style={styles.clearHit}
              onPress={() => {
                setQuery("");
                setPlacePredictions([]);
                setResolvedPlace(null);
                placesAbortRef.current?.abort();
              }}
              hitSlop={8}
              accessibilityLabel="Borrar texto"
            >
              <Ionicons name="close" size={22} color={colors.muted} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <SectionList
        style={styles.listFlex}
        sections={sections}
        keyExtractor={(item) => item.key}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={scrollListHeader}
        renderSectionHeader={renderSectionHeader}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        stickySectionHeadersEnabled={false}
        ListEmptyComponent={totalRows === 0 ? listEmpty : null}
      />
    </KeyboardAvoidingView>
  );
}

function ResultRow({
  item,
  colors,
  styles,
  onPress,
}: {
  item: SearchHit;
  colors: ThemeColors;
  styles: SearchScreenStyles;
  onPress?: () => void;
}) {
  const body = (
    <>
      <View style={styles.resultIcon}>
        <Ionicons
          name={KIND_ICONS[item.kind]}
          size={20}
          color={colors.muted}
        />
      </View>
      <View style={styles.resultBody}>
        <View style={styles.resultTitleRow}>
          <Text style={styles.resultKindTag}>
            {SEARCH_KIND_META[item.kind].short}
          </Text>
          <Text style={styles.resultTitle} numberOfLines={2}>
            {item.title}
          </Text>
        </View>
        <Text style={styles.resultSub} numberOfLines={2}>
          {item.subtitle}
        </Text>
        <View style={styles.resultMeta}>
          <StarRow
            count={Math.min(5, Math.max(0, item.rating))}
            color={colors.accent}
            size={12}
          />
          <Text style={styles.resultReviews}>({item.reviews})</Text>
        </View>
      </View>
    </>
  );

  if (onPress) {
    return (
      <TouchableOpacity
        style={styles.resultRow}
        onPress={onPress}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityLabel={`Abrir ficha: ${item.title}`}
      >
        {body}
      </TouchableOpacity>
    );
  }

  return <View style={styles.resultRow}>{body}</View>;
}
