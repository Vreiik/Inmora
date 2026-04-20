import { redirect } from "next/navigation";

/**
 * Compatibilidad: enlaces viejos a /login redirigen al inicio (login obligatorio en /).
 */
export default async function LoginRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const sp = await searchParams;
  const q = new URLSearchParams();
  if (typeof sp.next === "string" && sp.next.startsWith("/")) {
    q.set("next", sp.next);
  }
  if (sp.error) {
    q.set("error", String(sp.error));
  }
  const suffix = q.toString() ? `?${q.toString()}` : "";
  redirect(`/${suffix}`);
}
