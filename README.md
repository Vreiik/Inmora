# ALC — reseñas inmobiliarias RM (MVP)

La **base del producto** es la **app móvil** (`apps/mobile`, Expo + React Native). La **web** (`apps/web`, Next.js) acompaña para flujos que convienen en navegador (OAuth Google, exploración en escritorio, etc.) y puede crecer como vitrina o panel.

- **`apps/mobile`** — Expo: app nativa; Supabase listo; login Google en roadmap.
- **`apps/web`** — Next.js + Supabase (Google, edificios, reseñas).

## Lo mínimo que debes hacer tú

Lee **`docs/SOLO_ESTO.md`** (una página): pegar URL + clave, ejecutar un SQL en Supabase, y enlazar Google.

## Comprobar que Supabase está bien (recomendado)

Desde la **raíz** del repo (carpeta `ALC`):

```powershell
npm install
npm run check
```

Si algo falta (`.env.local`, clave mala, tablas sin crear), el script te lo dice en español.

## Arrancar la app (lo habitual)

```powershell
npm run dev
```

Arranca **Expo** (`apps/mobile`). Instala **Expo Go** en el celular, misma WiFi que la PC, y escanea el QR. Necesitas `apps/mobile/.env` con `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_ANON_KEY` (ver `apps/mobile/.env.example`).

## Arrancar la web

```powershell
npm run dev:web
```

La primera pantalla es **`/`** (marca **Inmora** + **Google**). Tras entrar, la app vive en **`/edificios`** y **`/buildings/*`** (todo lo demás exige sesión).

## Más detalle (opcional)

- [docs/SUPABASE.md](docs/SUPABASE.md) — referencia larga.
- [docs/SOLO_ESTO.md](docs/SOLO_ESTO.md) — checklist corto.
