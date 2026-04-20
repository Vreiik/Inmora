import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { BuildingReviewForm } from "./review-form";

type Props = { params: Promise<{ id: string }> };

function initials(commune: string, street: string) {
  const a = street.trim().charAt(0) || "E";
  const b = commune.trim().charAt(0) || "R";
  return (a + b).toUpperCase();
}

export default async function BuildingPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: building, error } = await supabase
    .from("buildings")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error || !building) {
    notFound();
  }

  const { data: reviews } = await supabase
    .from("building_reviews")
    .select("id, rating, body, created_at, user_id")
    .eq("building_id", id)
    .order("created_at", { ascending: false });

  const userIds = Array.from(
    new Set((reviews ?? []).map((r) => r.user_id).filter(Boolean)),
  );

  const { data: profiles } =
    userIds.length > 0
      ? await supabase.from("profiles").select("id, full_name").in("id", userIds)
      : { data: [] as { id: string; full_name: string | null }[] };

  const profileById = new Map((profiles ?? []).map((p) => [p.id, p]));

  const title =
    building.commercial_name ||
    (building.no_commercial_name ? "Edificio" : "Edificio");

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-10">
      <Link
        href="/edificios"
        className="text-sm text-zinc-600 underline-offset-4 hover:underline"
      >
        ← Edificios
      </Link>

      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <div className="flex h-40 items-center justify-center bg-gradient-to-br from-zinc-200 to-zinc-300 text-3xl font-semibold text-zinc-700">
          <span>{initials(building.commune, building.street)}</span>
        </div>
        <div className="space-y-2 p-5">
          <h1 className="text-2xl font-semibold text-zinc-900">{title}</h1>
          <p className="text-sm text-zinc-600">
            {building.commune} · {building.street} {building.number}
          </p>
          <p className="text-xs uppercase tracking-wide text-zinc-500">
            Región Metropolitana
          </p>
        </div>
      </div>

      <section>
        <h2 className="text-lg font-semibold text-zinc-900">Reseñas</h2>
        <ul className="mt-3 flex flex-col gap-4">
          {(reviews ?? []).length === 0 ? (
            <li className="text-sm text-zinc-600">
              Aún no hay reseñas. Sé el primero.
            </li>
          ) : (
            (reviews ?? []).map((r) => {
              const name =
                profileById.get(r.user_id)?.full_name ?? "Usuario verificado";
              return (
                <li
                  key={r.id}
                  className="rounded-xl border border-zinc-200 bg-white p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-zinc-900">
                      {name}
                    </span>
                    <span className="text-sm text-amber-700">
                      {"★".repeat(r.rating)}
                      {"☆".repeat(5 - r.rating)}
                    </span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-zinc-800">
                    {r.body}
                  </p>
                  <p className="mt-2 text-xs text-zinc-500">
                    {new Date(r.created_at).toLocaleDateString("es-CL")}
                  </p>
                </li>
              );
            })
          )}
        </ul>
      </section>

      <BuildingReviewForm buildingId={building.id} />
    </div>
  );
}
