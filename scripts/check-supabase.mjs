/**
 * Comprueba que apps/web/.env.local exista y que Supabase responda (clave + tablas).
 * Uso: desde la raíz del repo → npm run check
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.join(__dirname, "..");
const envPath = path.join(repoRoot, "apps", "web", ".env.local");

function parseEnvFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return null;
  }
  const raw = fs.readFileSync(filePath, "utf8");
  /** @type {Record<string, string>} */
  const out = {};
  for (const line of raw.split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i === -1) continue;
    const key = t.slice(0, i).trim();
    let val = t.slice(i + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    out[key] = val;
  }
  return out;
}

function fail(msg) {
  console.error("\n✖ " + msg + "\n");
  process.exit(1);
}

function ok(msg) {
  console.log("✓ " + msg);
}

/** @param {unknown} e */
function describeFetchError(e) {
  if (e instanceof Error) {
    const parts = [e.message];
    /** @type {unknown} */
    let c = e.cause;
    let depth = 0;
    while (c && depth < 5) {
      if (c instanceof Error) {
        parts.push(`causa: ${c.message}${c.code ? ` [${c.code}]` : ""}`);
        c = c.cause;
      } else if (typeof c === "object" && c !== null && "code" in c) {
        parts.push(`causa: ${String(/** @type {{ code?: string }} */ (c).code)}`);
        break;
      } else {
        parts.push(`causa: ${String(c)}`);
        break;
      }
      depth += 1;
    }
    if (e.name === "AggregateError" && "errors" in e) {
      const agg = /** @type {AggregateError} */ (e);
      for (const sub of agg.errors ?? []) {
        parts.push(`sub: ${sub instanceof Error ? sub.message : String(sub)}`);
      }
    }
    return parts.join("\n   ");
  }
  return String(e);
}

async function main() {
  console.log("\nComprobando Supabase (apps/web/.env.local)…\n");

  const env = parseEnvFile(envPath);
  if (!env) {
    fail(
      `No existe ${path.relative(repoRoot, envPath)}.\n` +
        "   Copia apps/web/.env.local.example → .env.local y pega URL + clave publicable.",
    );
  }

  const url = env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  const key = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    fail(
      "Faltan NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_ANON_KEY en .env.local.",
    );
  }

  if (!url.includes("supabase.co")) {
    console.warn("(!) La URL no parece un host supabase.co; revisa el copiar/pegar.");
  }

  ok("Variables encontradas en .env.local");

  let host;
  try {
    host = new URL(url).hostname;
  } catch {
    fail(
      "NEXT_PUBLIC_SUPABASE_URL no parece una URL válida (revisa espacios o caracteres raros).",
    );
  }
  console.log(`   Probando host: ${host}`);

  const headers = {
    apikey: key,
    Authorization: `Bearer ${key}`,
  };

  let res;
  try {
    res = await fetch(`${url}/rest/v1/buildings?select=id&limit=1`, {
      headers,
    });
  } catch (e) {
    fail(
      "No se pudo conectar a Supabase.\n\n" +
        "   Detalle técnico:\n   " +
        describeFetchError(e).split("\n").join("\n   ") +
        "\n\n" +
        "   Qué probar:\n" +
        "   · Abre en el navegador: " +
        url +
        "/rest/v1/ (debería cargar o mostrar JSON de PostgREST).\n" +
        "   · Desactiva VPN / prueba otra red o hotspot del celular.\n" +
        "   · Revisa antivirus o firewall que bloqueen Node.js.\n" +
        "   · En PowerShell prueba: curl.exe -I " +
        url +
        "\n",
    );
  }

  if (res.status === 401 || res.status === 403) {
    fail(
      "La clave fue rechazada (401/403). Revisa NEXT_PUBLIC_SUPABASE_ANON_KEY en el dashboard → Settings → API (publishable o anon).",
    );
  }

  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    fail("Respuesta inesperada del servidor (no JSON). HTTP " + res.status);
  }

  if (!res.ok) {
    const code = json?.code;
    const msg = json?.message ?? text;
    if (code === "PGRST205" || /could not find the table/i.test(String(msg))) {
      fail(
        "La tabla public.buildings no existe.\n" +
          "   En Supabase → SQL Editor: ejecuta el archivo supabase/migrations/20260416120000_init.sql",
      );
    }
    fail("Error HTTP " + res.status + ": " + msg);
  }

  ok("API REST responde y la tabla buildings existe.");

  let collabRes;
  try {
    collabRes = await fetch(
      `${url}/rest/v1/building_extra_addresses?select=id&limit=1`,
      { headers },
    );
  } catch {
    collabRes = null;
  }
  let agenciesRes;
  try {
    agenciesRes = await fetch(`${url}/rest/v1/agencies?select=id&limit=1`, {
      headers,
    });
  } catch {
    agenciesRes = null;
  }

  if (collabRes?.ok) {
    ok("Tablas colaborativas (building_extra_addresses) visibles.");
  } else if (collabRes) {
    const t = await collabRes.text();
    let j;
    try {
      j = t ? JSON.parse(t) : null;
    } catch {
      j = null;
    }
    const msg = j?.message ?? t;
    if (
      collabRes.status >= 400 &&
      /could not find the table|does not exist|PGRST205/i.test(String(msg))
    ) {
      console.warn(
        "\n(!) Falta la migración colaborativa (direcciones extra / confirmaciones).\n" +
          "   En SQL Editor ejecuta: supabase/migrations/20260419120000_building_collaboration.sql\n" +
          "   O bien: npm run db:link && npm run db:push (incluye también el seed de edificios demo).\n",
      );
    }
  }

  if (agenciesRes?.ok) {
    ok("Catálogo de inmobiliarias (agencies) visible.");
  } else if (agenciesRes) {
    const t = await agenciesRes.text();
    let j;
    try {
      j = t ? JSON.parse(t) : null;
    } catch {
      j = null;
    }
    const msg = j?.message ?? t;
    if (
      agenciesRes.status >= 400 &&
      /could not find the table|does not exist|PGRST205/i.test(String(msg))
    ) {
      console.warn(
        "\n(!) Falta la migración de inmobiliarias/constructoras.\n" +
          "   Ejecuta: supabase/migrations/20260420150000_agencies_and_developers.sql\n" +
          "   o npm run db:push\n",
      );
    }
  }

  console.log(
    "\nSiguiente:\n" +
      "   • App: npm run dev (Expo; ver README)\n" +
      "   • Web: npm run dev:web → http://localhost:3000 (login Google en la primera pantalla)\n" +
      "   • OAuth: docs/SOLO_ESTO.md sección 3.\n" +
      "   • Migraciones: npm run db:push (tras npm run db:link)\n",
  );
}

main();
