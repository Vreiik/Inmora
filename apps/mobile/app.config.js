const fs = require("fs");
const path = require("path");

/**
 * Lee un archivo .env estilo KEY=VAL (sin dependencia de dotenv).
 * Útil para reutilizar en desarrollo las mismas claves que la web (NEXT_PUBLIC_*).
 */
function parseEnvFile(filePath) {
  /** @type {Record<string, string>} */
  const env = {};
  if (!fs.existsSync(filePath)) return env;
  const text = fs.readFileSync(filePath, "utf8");
  for (const rawLine of text.split("\n")) {
    const line = rawLine.replace(/\r$/, "").trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    env[key] = val;
  }
  return env;
}

module.exports = ({ config }) => {
  const webLocal = parseEnvFile(
    path.join(__dirname, "..", "web", ".env.local"),
  );
  const mobileEnv = parseEnvFile(path.join(__dirname, ".env"));

  const supabaseUrl =
    mobileEnv.EXPO_PUBLIC_SUPABASE_URL ||
    webLocal.NEXT_PUBLIC_SUPABASE_URL ||
    undefined;
  const supabaseAnonKey =
    mobileEnv.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
    webLocal.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    undefined;

  return {
    ...config,
    extra: {
      ...(config.extra ?? {}),
      supabaseUrl,
      supabaseAnonKey,
    },
  };
};
