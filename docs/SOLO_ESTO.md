# Solo lo que tú tienes que hacer (mínimo)

El código ya está hecho. **Tú solo** conectas cuentas externas que nadie más puede hacer por ti.

## 0) Una sola vez en tu PC

En PowerShell, desde la carpeta del proyecto:

```powershell
cd apps\web
copy .env.local.example .env.local
npm install
```

Edita `apps\web\.env.local` y pega **solo dos líneas** desde Supabase (más abajo).

Comprueba que todo responde (desde la **raíz** del repo `ALC`):

```powershell
cd ..\..
npm run check
```

(Si `npm run check` no se reconoce, una vez en la raíz ejecuta `npm install` sin argumentos: crea el enlace al script del `package.json` raíz.)

Si `npm run check` falla, el propio script te dice qué falta (clave, SQL, etc.).

---

## 1) Supabase — pegar URL y clave (2 minutos)

1. [Dashboard Supabase](https://supabase.com/dashboard) → tu proyecto.
2. **Settings** (engranaje) → **API**.
3. Copia:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL=...`
   - Clave pública de cliente: **`sb_publishable_...`** o la **anon** larga (`eyJ...`) → `NEXT_PUBLIC_SUPABASE_ANON_KEY=...`

Guárdalas en `apps/web/.env.local`.

Vuelve a ejecutar `npm run check` desde la raíz.

---

## 2) Supabase — crear tablas (3 minutos)

1. En Supabase: **SQL Editor** → **New query**.
2. Abre en tu editor el archivo del repo: **`supabase/migrations/20260416120000_init.sql`**, copia **todo** el contenido, pégalo en Supabase y pulsa **Run**.

Vuelve a ejecutar `npm run check`.

---

## 3) Google — para “Entrar con Google” (10–15 minutos la primera vez)

Sin esto, el resto de la app puede cargar datos, pero **no podrás iniciar sesión**.

### A) Google Cloud

1. [Google Cloud Console](https://console.cloud.google.com/) → proyecto (o crea uno).
2. **APIs & Services** → **OAuth consent screen** (completa lo mínimo).
3. **Credentials** → **Create credentials** → **OAuth client ID** → tipo **Web application**.
4. En **Authorized redirect URIs** agrega **exactamente** la URL que muestra Supabase en **Authentication → Providers → Google** (suele ser `https://TU-PROYECTO.supabase.co/auth/v1/callback`).
5. Copia **Client ID** y **Client Secret**.

### B) Supabase

1. **Authentication** → **Providers** → **Google** → Enable → pega ID y Secret → Save.
2. **Authentication** → **URL Configuration**:
   - **Site URL:** `http://localhost:3000`
   - **Redirect URLs:** añade `http://localhost:3000/auth/callback`

---

## 4) Arrancar la web

Desde la raíz del repo:

```powershell
npm run dev:web
```

(o `cd apps\web` y `npm run dev`).

Abre [http://localhost:3000](http://localhost:3000) → **Entrar** → Google.

---

## Si algo falla

- **`npm run check`** te orienta antes de abrir el navegador.
- Guía con más detalle (opcional): [SUPABASE.md](./SUPABASE.md).
