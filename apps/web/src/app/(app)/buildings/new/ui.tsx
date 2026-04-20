"use client";

import { useActionState } from "react";
import { createBuilding, type CreateBuildingState } from "../actions";

export function BuildingForm() {
  const [state, formAction, pending] = useActionState<
    CreateBuildingState | undefined,
    FormData
  >(createBuilding, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium text-zinc-800">Comuna</span>
        <input
          name="commune"
          required
          placeholder="Ej: Las Condes"
          className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium text-zinc-800">Calle</span>
        <input
          name="street"
          required
          placeholder="Ej: Apoquindo"
          className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium text-zinc-800">Número</span>
        <input
          name="number"
          required
          placeholder="Ej: 4500"
          className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium text-zinc-800">Nombre comercial</span>
        <input
          name="commercial_name"
          placeholder="Ej: Torre del Valle"
          className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900"
        />
      </label>
      <label className="flex items-center gap-2 text-sm text-zinc-800">
        <input type="checkbox" name="no_commercial_name" className="size-4" />
        Sin nombre comercial
      </label>

      {state && !state.ok ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60"
      >
        {pending ? "Guardando…" : "Crear edificio"}
      </button>
    </form>
  );
}
