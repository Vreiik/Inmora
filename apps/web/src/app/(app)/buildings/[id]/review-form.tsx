"use client";

import { useActionState, useEffect } from "react";
import { upsertBuildingReview, type ReviewState } from "../review-actions";

type Props = { buildingId: string };

export function BuildingReviewForm({ buildingId }: Props) {
  const bound = upsertBuildingReview.bind(null, buildingId);
  const [state, formAction, pending] = useActionState<
    ReviewState | undefined,
    FormData
  >(bound, undefined);

  useEffect(() => {
    if (state?.ok) {
      const form = document.getElementById(
        `review-form-${buildingId}`,
      ) as HTMLFormElement | null;
      form?.reset();
    }
  }, [state, buildingId]);

  return (
    <form
      id={`review-form-${buildingId}`}
      action={formAction}
      className="mt-6 flex flex-col gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4"
    >
      <h2 className="text-sm font-semibold text-zinc-900">
        Tu reseña (estilo breve)
      </h2>
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-zinc-700">Calificación</span>
        <select
          name="rating"
          required
          className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900"
          defaultValue="5"
        >
          <option value="5">5 estrellas</option>
          <option value="4">4</option>
          <option value="3">3</option>
          <option value="2">2</option>
          <option value="1">1</option>
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-zinc-700">Comentario</span>
        <textarea
          name="body"
          required
          rows={4}
          placeholder="Ruido, ascensores, administración en el edificio…"
          className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900"
        />
      </label>
      {state && !state.ok ? (
        <p className="text-sm text-red-700">{state.error}</p>
      ) : null}
      {state?.ok ? (
        <p className="text-sm text-emerald-800">Reseña guardada.</p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-60"
      >
        {pending ? "Publicando…" : "Publicar reseña"}
      </button>
    </form>
  );
}
