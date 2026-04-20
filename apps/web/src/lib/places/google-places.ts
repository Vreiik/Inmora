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

const AUTOCOMPLETE_URL =
  "https://maps.googleapis.com/maps/api/place/autocomplete/json";
const DETAILS_URL = "https://maps.googleapis.com/maps/api/place/details/json";

function apiKey(): string | null {
  const k = process.env.GOOGLE_MAPS_API_KEY?.trim();
  return k || null;
}

export async function googlePlaceAutocomplete(
  input: string,
): Promise<PlacePrediction[]> {
  const key = apiKey();
  if (!key) return [];

  const u = new URL(AUTOCOMPLETE_URL);
  u.searchParams.set("input", input);
  u.searchParams.set("key", key);
  u.searchParams.set("language", "es");
  u.searchParams.set("components", "country:cl");

  const res = await fetch(u.toString());
  if (!res.ok) return [];
  const data = (await res.json()) as {
    status: string;
    predictions?: Array<{
      description: string;
      place_id: string;
      structured_formatting?: {
        main_text: string;
        secondary_text: string;
      };
    }>;
  };

  if (data.status !== "OK" && data.status !== "ZERO_RESULTS") return [];

  const preds = data.predictions ?? [];
  return preds.slice(0, 8).map((p) => ({
    place_id: p.place_id,
    description: p.description,
    main_text: p.structured_formatting?.main_text ?? p.description,
    secondary_text: p.structured_formatting?.secondary_text ?? "",
  }));
}

export async function googlePlaceDetails(
  placeId: string,
): Promise<PlaceDetails | null> {
  const key = apiKey();
  if (!key) return null;

  const u = new URL(DETAILS_URL);
  u.searchParams.set("place_id", placeId);
  u.searchParams.set("key", key);
  u.searchParams.set("language", "es");
  u.searchParams.set(
    "fields",
    "place_id,formatted_address,geometry/location,name",
  );

  const res = await fetch(u.toString());
  if (!res.ok) return null;
  const data = (await res.json()) as {
    status: string;
    result?: {
      place_id?: string;
      formatted_address?: string;
      name?: string;
      geometry?: { location?: { lat: number; lng: number } };
    };
  };

  if (data.status !== "OK" || !data.result) return null;
  const r = data.result;
  const lat = r.geometry?.location?.lat;
  const lng = r.geometry?.location?.lng;
  if (typeof lat !== "number" || typeof lng !== "number") return null;

  return {
    place_id: r.place_id ?? placeId,
    formatted_address: r.formatted_address ?? "",
    lat,
    lng,
    name: r.name ?? null,
  };
}
