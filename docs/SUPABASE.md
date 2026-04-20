# Cómo asociar este proyecto con Supabase (Chile / RM)

Esta guía conecta **Next.js (`apps/web`)** y, a futuro, **Expo (`apps/mobile`)** con un proyecto Supabase: claves, Google OAuth, SQL inicial y URLs de redirección.

## 1) Crear el proyecto en Supabase

1. Entra a [https://supabase.com](https://supabase.com) y crea una cuenta.
2. **New project** → elige región cercana (p. ej. `South America`).
3. Anota la **database password** (solo para administración avanzada; el cliente web usa la **anon key**).

## 2) Obtener URL y clave pública (lo que “asocia” la app al backend)

1. En el dashboard: **Project Settings** (engranaje) → **API**.
2. Copia:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - Clave de cliente para el navegador → `NEXT_PUBLIC_SUPABASE_ANON_KEY`  
     Puede ser la clásica **anon** (JWT que empieza con `eyJ...`) o la nueva **publishable** (`sb_publishable_...`). En el `.env` usamos el mismo nombre de variable para ambas.

## 3) Variables de entorno en la web

En `apps/web`:

1. Copia el ejemplo:

   ```bash
   copy .env.local.example .env.local
   ```

   (En PowerShell también puedes duplicar el archivo manualmente.)

2. Pega URL y anon key en `.env.local`:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://TU-REF.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   ```

3. Arranca la web:

   ```bash
   cd apps/web
   npm run dev
   ```

La app usa esas variables en:

- `src/lib/supabase/client.ts` (navegador)
- `src/lib/supabase/server.ts` y `src/middleware.ts` (servidor / cookies de sesión)

## 4) Crear tablas y políticas (SQL)

1. En Supabase: **SQL Editor** → **New query**.
2. Pega el contenido de `supabase/migrations/20260416120000_init.sql` y ejecútalo (**Run**).

Eso crea:

- `profiles` (perfil público ligado a `auth.users`)
- `buildings` con `address_key` **único** (una ficha por dirección normalizada en RM)
- `building_reviews` (una reseña por usuario por edificio)

> Si prefieres CLI: instala [Supabase CLI](https://supabase.com/docs/guides/cli) y luego `supabase link` + `supabase db push` apuntando a este repo (opcional).

## 5) Google Sign-In (OAuth)

### 5.1 Consola de Google Cloud

1. [Google Cloud Console](https://console.cloud.google.com/) → crea proyecto (o usa uno existente).
2. **APIs & Services** → **OAuth consent screen** (tipo *External* está bien para pruebas).
3. **Credentials** → **Create credentials** → **OAuth client ID** → tipo **Web application**.
4. En **Authorized redirect URIs** agrega **exactamente** la URL que te da Supabase:

   - Supabase dashboard → **Authentication** → **Providers** → **Google**  
   - Ahí aparece el **Callback URL** tipo  
     `https://TU-REF.supabase.co/auth/v1/callback`  
     Cópiala y pégala en Google Cloud como redirect URI.

5. Copia **Client ID** y **Client Secret**.

### 5.2 Activar Google en Supabase

1. **Authentication** → **Providers** → **Google** → Enable.
2. Pega **Client ID** y **Client Secret** → Save.

### 5.3 URL de retorno a tu app local (Next.js)

Tu ruta de intercambio de código es:

- `http://localhost:3000/auth/callback` (desarrollo)

Agrégala en Supabase:

1. **Authentication** → **URL Configuration**
2. **Redirect URLs**: añade `http://localhost:3000/auth/callback`
3. **Site URL**: por ahora puede ser `http://localhost:3000`

En producción (Vercel u otro host), repite con `https://TU-DOMINIO/auth/callback` y actualiza **Site URL**.

El flujo es:

1. Usuario pulsa “Continuar con Google” → `signInWithOAuth` (ver `src/app/login/login-form.tsx`).
2. Google autentica y redirige a **Supabase** (`.../auth/v1/callback`).
3. Supabase redirige a tu app: `/auth/callback?code=...&next=...`
4. `src/app/auth/callback/route.ts` ejecuta `exchangeCodeForSession` y guarda cookies de sesión.

## 6) Móvil (Expo) — misma instancia Supabase

1. En `apps/mobile`, crea `.env` (no lo subas a git):

   ```env
   EXPO_PUBLIC_SUPABASE_URL=https://TU-REF.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   ```

2. Cliente de ejemplo: `apps/mobile/lib/supabase.ts`.

OAuth con Google en Expo requiere **deep link** (`scheme` en `app.json`, ya puesto como `alc`) y suele usar `expo-auth-session` / `WebBrowser`. Para el MVP, la web ya tiene login completo; en móvil puedes consumer datos públicos o completar el flujo OAuth en un siguiente paso.

## 7) Comprobar que todo quedó bien

1. SQL ejecutado sin errores.
2. `.env.local` en `apps/web` con las dos variables.
3. `npm run dev:web` (raíz del repo) o `npm run dev` dentro de `apps/web` → **Entrar con Google** → vuelves logueado.
4. **Crear edificio** → si repites la misma comuna/calle/número, debe fallar por **dirección duplicada** (`address_key` único).

## Problemas frecuentes

- **`Invalid API key`**: anon key mal copiada o variables sin reiniciar el servidor (`Ctrl+C` y vuelve a arrancar `npm run dev:web` o el `npm run dev` de `apps/web`).
- **OAuth redirige pero no inicia sesión**: falta `http://localhost:3000/auth/callback` en **Redirect URLs** de Supabase, o el Client ID/Secret mal configurados.
- **RLS / permis denied**: revisa que el SQL de migración se aplicó completo; las políticas permiten `select` público en edificios/reseñas e `insert` solo a usuarios autenticados.
