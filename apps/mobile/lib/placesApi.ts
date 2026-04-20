export type PlacePrediction = {
  place_id: string;
  description: string;
  main_text: string;
  secondary_text: string;
};

export type PlaceDetails = {
  place_id: string;
  formatted_address: string;
  lat: number;
  lng: number;
  name: string | null;
};

function webBase(): string {
  const raw = process.env.EXPO_PUBLIC_WEB_API_URL?.trim() ?? "";
  return raw.replace(/\/$/, "");
}

export function placesApiConfigured(): boolean {
  return Boolean(webBase());
}

export async function fetchPlacePredictions(
  q: string,
  signal?: AbortSignal,
): Promise<PlacePrediction[]> {
  const base = webBase();
  const t = q.trim();
  if (!base || t.length < 3) return [];

  const url = `${base}/api/places/autocomplete?q=${encodeURIComponent(t)}`;
  const res = await fetch(url, { signal });
  if (!res.ok) return [];
  const j = (await res.json()) as { predictions?: PlacePrediction[] };
  return Array.isArray(j.predictions) ? j.predictions : [];
}

export async function fetchPlaceDetails(
  placeId: string,
  signal?: AbortSignal,
): Promise<PlaceDetails | null> {
  const base = webBase();
  if (!base) return null;

  const url = `${base}/api/places/details?place_id=${encodeURIComponent(placeId)}`;
  const res = await fetch(url, { signal });
  if (!res.ok) return null;
  const j = (await res.json()) as { detail?: PlaceDetails };
  return j.detail ?? null;
}
