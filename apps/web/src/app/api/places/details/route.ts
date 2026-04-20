import { NextResponse } from "next/server";
import { googlePlaceDetails, type PlaceDetails } from "@/lib/places/google-places";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const placeId = searchParams.get("place_id")?.trim() ?? "";
  if (!placeId) {
    return NextResponse.json({ error: "place_id requerido" }, { status: 400 });
  }

  const admin = createAdminClient();

  if (admin) {
    const { data: row, error } = await admin
      .from("places_details_cache")
      .select("place_id, formatted_address, lat, lng, name")
      .eq("place_id", placeId)
      .maybeSingle();

    if (!error && row) {
      await admin
        .from("places_details_cache")
        .update({ last_hit_at: new Date().toISOString() })
        .eq("place_id", placeId);

      const detail: PlaceDetails = {
        place_id: row.place_id,
        formatted_address: row.formatted_address,
        lat: row.lat,
        lng: row.lng,
        name: row.name,
      };
      return NextResponse.json({ detail, source: "cache" });
    }
  }

  const detail = await googlePlaceDetails(placeId);
  if (!detail) {
    return NextResponse.json({ error: "No se pudo resolver el lugar" }, { status: 404 });
  }

  if (admin) {
    await admin.from("places_details_cache").upsert(
      {
        place_id: detail.place_id,
        formatted_address: detail.formatted_address,
        lat: detail.lat,
        lng: detail.lng,
        name: detail.name,
        last_hit_at: new Date().toISOString(),
      },
      { onConflict: "place_id" },
    );
  }

  return NextResponse.json({ detail, source: "google" });
}
