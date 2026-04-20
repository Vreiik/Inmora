import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { LandingClient } from "./landing-client";

function sanitizeNext(raw: string | undefined): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/home";
  }
  return raw;
}

export default async function LandingPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string; reason?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const sp = await searchParams;
  const nextPath = sanitizeNext(sp.next);

  if (user) {
    redirect(nextPath);
  }

  return (
    <LandingClient
      nextPath={nextPath}
      authError={sp.error}
      oauthReason={sp.reason}
    />
  );
}
