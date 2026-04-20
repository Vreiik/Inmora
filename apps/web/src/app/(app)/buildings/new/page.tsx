import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { BuildingForm } from "./ui";

export default async function NewBuildingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/?next=/buildings/new");
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6 px-4 py-10">
      <div>
        <Link
          href="/edificios"
          className="text-sm text-zinc-600 underline-offset-4 hover:underline"
        >
          ← Volver a edificios
        </Link>
        <h1 className="mt-4 text-2xl font-semibold text-zinc-900">
          Crear edificio (RM)
        </h1>
        <p className="mt-2 text-sm text-zinc-600">
          Una sola ficha por dirección. Si ya existe, el sistema te lo indicará.
        </p>
      </div>
      <BuildingForm />
    </div>
  );
}
