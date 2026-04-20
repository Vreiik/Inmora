"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type CreateBuildingState =
  | { ok: true }
  | { ok: false; error: string; code?: "duplicate_address" | "validation" };

export async function createBuilding(
  _prev: CreateBuildingState | undefined,
  formData: FormData,
): Promise<CreateBuildingState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Debes iniciar sesión.", code: "validation" };
  }

  const commune = String(formData.get("commune") ?? "").trim();
  const street = String(formData.get("street") ?? "").trim();
  const number = String(formData.get("number") ?? "").trim();
  const noCommercialName = formData.get("no_commercial_name") === "on";
  const commercialName = String(formData.get("commercial_name") ?? "").trim();

  if (!commune || !street || !number) {
    return {
      ok: false,
      error: "Comuna, calle y número son obligatorios.",
      code: "validation",
    };
  }

  if (!noCommercialName && !commercialName) {
    return {
      ok: false,
      error: "Indica nombre comercial o marca “sin nombre comercial”.",
      code: "validation",
    };
  }

  const { data, error } = await supabase
    .from("buildings")
    .insert({
      created_by: user.id,
      region_code: "RM",
      commune,
      street,
      number,
      commercial_name: noCommercialName ? null : commercialName,
      no_commercial_name: noCommercialName,
      use_placeholder_cover: true,
    })
    .select("id")
    .single();

  if (error) {
    if (error.code === "23505") {
      return {
        ok: false,
        error:
          "Ya existe un edificio con esa dirección en la RM. Abre la ficha existente o reporta un error.",
        code: "duplicate_address",
      };
    }
    return { ok: false, error: error.message };
  }

  revalidatePath("/edificios");
  revalidatePath(`/buildings/${data.id}`);
  redirect(`/buildings/${data.id}`);
}
