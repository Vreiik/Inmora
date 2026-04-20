import { NextResponse } from "next/server";
import {
  buildingAddressLine,
  buildingDisplayName,
  buildingMatchesQuery,
  type BuildingSearchRow,
} from "@/lib/buildings/query";
import { createClient } from "@/lib/supabase/server";

const MAX_FETCH = 500;
const MAX_RESPONSE = 14;

type Suggestion = {
  id: string;
  title: string;
  subtitle: string;
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const qRaw = searchParams.get("q")?.trim() ?? "";

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ suggestions: [] as Suggestion[] }, {
      status: 401,
    });
  }

  const { data, error } = await supabase
    .from("buildings")
    .select(
      "id, commune, street, number, commercial_name, no_commercial_name",
    )
    .order("created_at", { ascending: false })
    .limit(MAX_FETCH);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const rows: BuildingSearchRow[] = (data ?? []) as BuildingSearchRow[];

  const filtered = qRaw
    ? rows.filter((b) => buildingMatchesQuery(b, qRaw))
    : rows;

  const suggestions: Suggestion[] = filtered.slice(0, MAX_RESPONSE).map((b) => ({
    id: b.id,
    title: buildingDisplayName(b),
    subtitle: buildingAddressLine(b),
  }));

  return NextResponse.json({ suggestions });
}
