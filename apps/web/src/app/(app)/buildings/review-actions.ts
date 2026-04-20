"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export type ReviewState =
  | { ok: true }
  | { ok: false; error: string };

export async function upsertBuildingReview(
  buildingId: string,
  _prev: ReviewState | undefined,
  formData: FormData,
): Promise<ReviewState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Debes iniciar sesión." };
  }

  const rating = Number(formData.get("rating"));
  const body = String(formData.get("body") ?? "").trim();

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { ok: false, error: "Elige una calificación de 1 a 5." };
  }
  if (body.length < 8) {
    return { ok: false, error: "Escribe al menos 8 caracteres." };
  }

  const { error } = await supabase.from("building_reviews").upsert(
    {
      building_id: buildingId,
      user_id: user.id,
      rating,
      body,
    },
    { onConflict: "building_id,user_id" },
  );

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath(`/buildings/${buildingId}`);
  return { ok: true };
}
