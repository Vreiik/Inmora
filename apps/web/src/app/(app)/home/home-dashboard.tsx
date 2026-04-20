"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { BuildingSearchBar } from "@/components/building-search-bar";

const categories = [
  { id: "edificios", label: "Edificios" },
  { id: "constructoras", label: "Constructoras" },
  { id: "inmobiliarias", label: "Inmobiliarias" },
] as const;

const featured = [
  {
    id: "1",
    name: "Edificio Luxor",
    address: "Av. Las Condes, 1234",
    reviews: 128,
    image:
      "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=640&q=80",
  },
  {
    id: "2",
    name: "Torre Costanera",
    address: "Av. Costanera Sur, 560",
    reviews: 94,
    image:
      "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=640&q=80",
  },
];

const recent = [
  { id: "a", name: "Edificio Luxor", reviews: 128 },
  { id: "b", name: "Torre Costanera", reviews: 56 },
  { id: "c", name: "Parque Arauco", reviews: 203 },
];

function Stars({ className = "text-xs tracking-tight" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center leading-none text-[#6ee7b7] ${className}`}
      aria-hidden
    >
      ★★★★★
    </span>
  );
}

export function HomeDashboard() {
  const [active, setActive] = useState<(typeof categories)[number]["id"]>(
    "edificios",
  );

  return (
    <div className="relative mx-auto w-full max-w-lg px-4 pb-12 pt-6 sm:max-w-2xl">
      <div
        className="pointer-events-none absolute -top-24 left-1/2 h-72 w-80 -translate-x-1/2 rounded-full opacity-40 blur-3xl"
        style={{ backgroundColor: "rgba(52, 211, 153, 0.22)" }}
        aria-hidden
      />

      <header className="relative mb-6 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-900/80 text-lg">
            <span className="text-[#6ee7b7]" aria-hidden>
              ▤
            </span>
          </span>
          <span className="text-xl font-bold tracking-tight text-white">
            Inmora
          </span>
        </div>
        <button
          type="button"
          className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-900/80 text-zinc-100"
          aria-label="Notificaciones"
        >
          <span className="text-lg" aria-hidden>
            🔔
          </span>
          <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[#6ee7b7] ring-2 ring-zinc-900" />
        </button>
      </header>

      <BuildingSearchBar className="relative mt-4" />

      <div className="relative mt-6 flex gap-2.5 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {categories.map((c) => {
          const isOn = c.id === active;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setActive(c.id)}
              className={`shrink-0 rounded-2xl border px-4 py-2.5 text-sm font-semibold transition ${
                isOn
                  ? "border-[#6ee7b7]/40 bg-zinc-900 text-white"
                  : "border-transparent bg-zinc-900/80 text-zinc-500 hover:text-zinc-300"
              }`}
            >
              {c.label}
            </button>
          );
        })}
      </div>

      <section className="relative mt-8">
        <h2 className="mb-3 text-base font-bold text-white">
          Valoraciones destacadas
        </h2>
        <div className="flex gap-3.5 overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {featured.map((f) => (
            <article
              key={f.id}
              className="flex w-[min(300px,85vw)] shrink-0 overflow-hidden rounded-[1.25rem] border border-zinc-800 bg-zinc-900/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
            >
              <div className="relative h-[130px] w-[108px] shrink-0">
                <Image
                  src={f.image}
                  alt=""
                  fill
                  className="block object-cover"
                  sizes="108px"
                />
              </div>
              <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 px-4 py-3">
                <p className="truncate font-bold text-white">{f.name}</p>
                <p className="text-xs leading-snug text-zinc-500">{f.address}</p>
                <p className="mt-1 flex items-center gap-2 text-xs leading-none text-zinc-500">
                  <Stars className="text-sm tracking-tight" />
                  <span className="leading-none">({f.reviews})</span>
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="relative mt-10">
        <h2 className="mb-3 text-base font-bold text-white">Actividad reciente</h2>
        <div className="overflow-hidden rounded-[1.25rem] border border-zinc-800 bg-zinc-900/90">
          <ul className="flex flex-col gap-0.5 py-2 pl-3 pr-3">
            {recent.map((r) => (
              <li
                key={r.id}
                className="flex items-center gap-2.5 rounded-xl py-2.5 pr-1"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-800 text-[#6ee7b7]">
                  📍
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white">
                    {r.name}
                  </p>
                  <p className="mt-0.5 flex items-center gap-2 text-xs leading-none text-zinc-500">
                    <Stars />
                    <span className="leading-none">({r.reviews})</span>
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="relative mt-10 grid gap-3 sm:grid-cols-2">
        <Link
          href="/edificios"
          className="rounded-2xl border border-zinc-800 bg-zinc-900/80 px-5 py-4 text-sm font-semibold text-white transition hover:border-zinc-600"
        >
          Ver catálogo de edificios
        </Link>
        <Link
          href="/buildings/new"
          className="rounded-2xl border border-zinc-800 bg-zinc-900/80 px-5 py-4 text-sm font-semibold text-white transition hover:border-zinc-600"
        >
          Crear edificio
        </Link>
      </div>
    </div>
  );
}
