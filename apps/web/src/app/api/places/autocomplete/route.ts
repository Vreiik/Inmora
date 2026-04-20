import { NextResponse } from "next/server";
import { googlePlaceAutocomplete, type PlacePrediction } from "@/lib/places/google-places";
import { normalizePlacesQueryKey } from "@/lib/places/normalize";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const qRaw = searchParams.get("q")?.trim() ?? "";
  if (qRaw.length < 3) {
    return NextResponse.json({ predictions: [] as PlacePrediction[], source: "skip" });
  }

  const queryKey = normalizePlacesQueryKey(qRaw);
  const admin = createAdminClient();

  if (admin) {
    const { data: row, error } = await admin
      .from("places_autocomplete_cache")
      .select("predictions, expires_at")
      .eq("query_key", queryKey)
      .maybeSingle();

    if (!error && row?.predictions && Array.isArray(row.predictions)) {
      const exp = row.expires_at ? new Date(String(row.expires_at)) : null;
      if (exp && !Number.isNaN(exp.getTime()) && exp.getTime() > Date.now()) {
        await admin
          .from("places_autocomplete_cache")
          .update({ last_hit_at: new Date().toISOString() })
          .eq("query_key", queryKey);

        return NextResponse.json({
          predictions: row.predictions as PlacePrediction[],
          source: "cache",
        });
      }
    }
  }

  const predictions = await googlePlaceAutocomplete(qRaw);

  if (admin && predictions.length > 0) {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 90);
    await admin.from("places_autocomplete_cache").upsert(
      {
        query_key: queryKey,
        predictions,
        last_hit_at: new Date().toISOString(),
        expires_at: expiresAt.toISOString(),
      },
      { onConflict: "query_key" },
    );
  }

  return NextResponse.json({ predictions, source: "google" });
}
