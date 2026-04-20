"use client";

import Image from "next/image";

import { GoogleSignInButton } from "@/components/google-sign-in-button";

type Props = {
  nextPath: string;
  authError?: string;
  oauthReason?: string;
};

export function LandingClient({ nextPath, authError, oauthReason }: Props) {
  return (
    <div className="relative flex min-h-[calc(100vh-0px)] flex-col items-center justify-center overflow-hidden bg-zinc-950 px-6 py-16 text-center">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_90%_70%_at_50%_-10%,rgba(52,211,153,0.22),transparent_55%)]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/40 to-transparent" />

      <div className="relative z-10 flex max-w-lg flex-col items-center gap-8">
        <div className="flex flex-col items-center">
          <div className="flex w-full max-w-[min(92vw,320px)] flex-col items-center gap-[2px] sm:max-w-[400px] md:max-w-[440px]">
            {/* El asset trae mucho transparente abajo; recortamos con aspect-ratio + object-top para que los 2px midan desde el dibujo real */}
            <div className="inmora-landing-logo relative aspect-[1152/555] w-full shrink-0 overflow-hidden">
              <Image
                src="/logo_azul.svg"
                alt=""
                fill
                priority
                sizes="(max-width: 640px) 92vw, 440px"
                className="object-cover object-top select-none"
              />
            </div>
            <h1 className="inmora-landing-title text-5xl font-semibold leading-tight tracking-tight text-white sm:text-6xl md:text-7xl">
              Inmora
            </h1>
          </div>
          <p className="mt-5 max-w-md text-balance text-sm leading-relaxed text-zinc-400 sm:mt-6 sm:text-base">
            Reseñas de edificios, administración y corredoras en la Región
            Metropolitana. Entra con Google para continuar.
          </p>
        </div>

        {authError === "auth" ? (
          <p className="max-w-md rounded-xl border border-red-500/30 bg-red-950/40 px-4 py-3 text-sm text-red-100">
            No se pudo completar el inicio de sesión. Intenta de nuevo.
          </p>
        ) : null}
        {authError === "config" ? (
          <p className="max-w-md rounded-xl border border-amber-500/30 bg-amber-950/40 px-4 py-3 text-sm text-amber-100">
            Falta configurar Supabase en el servidor (variables de entorno).
            Revisa <span className="font-mono text-xs">apps/web/.env.local</span> y
            reinicia el servidor de desarrollo.
          </p>
        ) : null}
        {authError === "oauth" ? (
          <p className="max-w-md rounded-xl border border-red-500/30 bg-red-950/40 px-4 py-3 text-sm text-red-100">
            No se pudo abrir el inicio de sesión con Google.
            {oauthReason ? (
              <>
                {" "}
                Detalle:{" "}
                {(() => {
                  try {
                    return decodeURIComponent(oauthReason);
                  } catch {
                    return oauthReason;
                  }
                })()}
              </>
            ) : null}
          </p>
        ) : null}

        <div className="flex w-full flex-col items-center gap-3">
          <GoogleSignInButton
            nextPath={nextPath}
            label="Entrar con Google"
          />
          <p className="text-xs text-zinc-500">
            El acceso a la app es solo con cuenta Google.
          </p>
        </div>
      </div>
    </div>
  );
}
