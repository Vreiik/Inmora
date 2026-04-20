import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

function safeNextPath(raw: string | null): string {
  if (raw && raw.startsWith("/") && !raw.startsWith("//")) {
    return raw;
  }
  return "/home";
}

/**
 * Inicia OAuth con Google en el servidor.
 * Así el usuario hace un GET síncrono (enlace) y el navegador no bloquea el redirect tras await en el cliente.
 */
export async function GET(request: NextRequest) {
  const reqUrl = new URL(request.url);
  const origin = reqUrl.origin;
  const safeNext = safeNextPath(reqUrl.searchParams.get("next"));
  const callback = `${origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl?.trim() || !supabaseKey?.trim()) {
    return NextResponse.redirect(new URL("/?error=config", origin));
  }

  type SetCookie = {
    name: string;
    value: string;
    options: Parameters<NextResponse["cookies"]["set"]>[2];
  };
  const batches: { cookies: SetCookie[]; headers: Record<string, string> }[] =
    [];

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        batches.push({
          cookies: cookiesToSet as SetCookie[],
          headers,
        });
      },
    },
  });

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: callback,
      skipBrowserRedirect: true,
    },
  });

  if (error || !data?.url) {
    const msg = error?.message ?? "no_oauth_url";
    return NextResponse.redirect(
      new URL(`/?error=oauth&reason=${encodeURIComponent(msg)}`, origin),
    );
  }

  const res = NextResponse.redirect(data.url);
  for (const batch of batches) {
    for (const { name, value, options } of batch.cookies) {
      res.cookies.set(name, value, options);
    }
    Object.entries(batch.headers).forEach(([key, value]) => {
      res.headers.set(key, value);
    });
  }

  return res;
}
