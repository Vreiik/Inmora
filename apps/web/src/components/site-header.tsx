import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { SignOutButton } from "./sign-out-button";

export async function SiteHeader() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <header className="border-b border-zinc-800/80 bg-[#060807]/90 backdrop-blur-sm">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4">
        <Link
          href="/home"
          className="text-sm font-bold tracking-tight text-white"
        >
          Inmora
        </Link>
        <nav className="flex items-center gap-2 text-sm sm:gap-3">
          <Link
            href="/home"
            className="rounded-lg px-2 py-1.5 text-zinc-400 transition hover:bg-zinc-800/80 hover:text-white"
          >
            Inicio
          </Link>
          <Link
            href="/edificios"
            className="rounded-lg px-2 py-1.5 text-zinc-400 transition hover:bg-zinc-800/80 hover:text-white"
          >
            Edificios
          </Link>
          <Link
            href="/buildings/new"
            className="hidden rounded-lg px-2 py-1.5 text-zinc-400 transition hover:bg-zinc-800/80 hover:text-white sm:inline"
          >
            Crear edificio
          </Link>
          {user ? (
            <span className="flex items-center gap-2 text-zinc-500">
              <span className="hidden max-w-[140px] truncate sm:inline">
                {user.email}
              </span>
              <SignOutButton />
            </span>
          ) : (
            <Link
              href="/"
              className="rounded-lg border border-[#6ee7b7]/40 bg-zinc-900 px-3 py-1.5 font-medium text-[#6ee7b7] transition hover:bg-zinc-800"
            >
              Entrar
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
