# Migraciones Supabase (ALC)

Las definiciones SQL viven en `migrations/` y se aplican en orden por nombre.

## Aplicar cambios en el proyecto **hosted** (recomendado)

1. Instala dependencias en la raíz del repo (`npm install` ya incluye la CLI).
2. Autenticación (una vez): `npm run db:login`
3. Enlaza tu proyecto remoto (una vez; pide el **Project ref** del dashboard): `npm run db:link`
4. Sube migraciones pendientes: `npm run db:push`

En Windows, si el antivirus o *Device Guard* bloquea `supabase.exe`, usa el **SQL Editor** del dashboard o ejecuta la CLI desde una ruta permitida.

Si la CLI no está disponible (políticas de empresa, etc.), abre **Supabase Dashboard → SQL Editor** y pega el contenido de cada archivo `.sql` en orden.

## Desarrollo local (opcional)

- Arrancar stack Docker: `npm run db:start`  
- Parar: `npm run db:stop`

Ajusta `[db] major_version` en `config.toml` a la misma versión mayor de Postgres que tu proyecto hosted (`SHOW server_version;` en el SQL Editor).

## Comprobar conexión y tablas

Desde la raíz del monorepo: `npm run check` (usa `apps/web/.env.local`).

La migración `20260420160000_seed_demo_buildings.sql` crea tres edificios de ejemplo (Luxor, Torre Costanera, Parque Arauco) con UUID fijos para que el carrusel «Valoraciones destacadas» en la app abra fichas reales.

## Si `db:push` falla con “policy already exists”

Suele pasar cuando el esquema ya se aplicó antes a mano en el SQL Editor. Las migraciones del repo usan `DROP POLICY IF EXISTS` antes de crear políticas para poder re-ejecutarse.

1. Vuelve a lanzar: `npm run db:push`
2. Si el CLI sigue bloqueado en una versión “a medias”, revisa `supabase migration list` y la [documentación de `migration repair`](https://supabase.com/docs/reference/cli/supabase-migration-repair).
