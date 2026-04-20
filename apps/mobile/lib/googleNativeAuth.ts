import Constants, { ExecutionEnvironment } from "expo-constants";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { Platform } from "react-native";
import { supabase } from "./supabase";

WebBrowser.maybeCompleteAuthSession();

/**
 * URI de retorno OAuth (Google → Supabase → app). Debe coincidir **exactamente**
 * con una entrada en Supabase → Authentication → URL Configuration → Redirect URLs.
 *
 * En Expo Go + celular físico, si Metro reporta `localhost`, el sistema abre
 * `exp://localhost:8081` **en el teléfono** (no en tu PC) → "localhost rechazó la conexión".
 * Se intenta corregir con `Constants.linkingUri`; si no, usa EXPO_PUBLIC_AUTH_REDIRECT_URI.
 */
export function getOAuthRedirectUri(): string {
  const fromEnv = process.env.EXPO_PUBLIC_AUTH_REDIRECT_URI?.trim();
  if (fromEnv) {
    return fromEnv;
  }

  const uri = Linking.createURL("auth/callback");

  if (Platform.OS === "web") {
    return uri;
  }

  if (
    Constants.executionEnvironment === ExecutionEnvironment.Standalone ||
    Constants.executionEnvironment === ExecutionEnvironment.Bare
  ) {
    return uri;
  }

  if (!uri.includes("localhost") && !uri.includes("127.0.0.1")) {
    return uri;
  }

  const linking = Constants.linkingUri ?? "";
  try {
    if (linking.startsWith("exp://")) {
      const withoutScheme = linking.replace(/^exp:\/\//, "");
      const hostPort = withoutScheme.split("/")[0]?.trim();
      if (
        hostPort &&
        !hostPort.startsWith("localhost") &&
        !hostPort.startsWith("127.")
      ) {
        const fixed = `exp://${hostPort}/--/auth/callback`;
        if (__DEV__) {
          console.warn(
            "[auth] OAuth redirect: localhost del packager sustituido por linkingUri:",
            fixed,
          );
        }
        return fixed;
      }
    }
  } catch {
    /* ignore */
  }

  return uri;
}

function isBrokenLocalhostNative(uri: string): boolean {
  return (
    Platform.OS !== "web" &&
    (uri.includes("localhost") || uri.includes("127.0.0.1"))
  );
}

async function finishOAuthReturnUrl(url: string): Promise<{ error?: string }> {
  if (!supabase) return { error: "missing_supabase" };

  const hashIdx = url.indexOf("#");
  if (hashIdx !== -1) {
    const params = new URLSearchParams(url.slice(hashIdx + 1));
    const access_token = params.get("access_token");
    const refresh_token = params.get("refresh_token");
    if (access_token && refresh_token) {
      const { error } = await supabase.auth.setSession({
        access_token,
        refresh_token,
      });
      if (error) return { error: error.message };
      return {};
    }
  }

  try {
    const parsed = new URL(url);
    const code = parsed.searchParams.get("code");
    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) return { error: error.message };
      return {};
    }
  } catch {
    /* ignore */
  }

  return { error: "no_tokens" };
}

/**
 * Inicio de sesión con Google vía Supabase (misma instancia que la web).
 */
export async function signInWithGoogleNative(): Promise<{ error?: string }> {
  if (!supabase) return { error: "missing_supabase" };

  const redirectTo = getOAuthRedirectUri();

  if (isBrokenLocalhostNative(redirectTo)) {
    return {
      error:
        "El retorno de Google usa localhost; en un celular físico eso apunta al propio teléfono, no a tu PC. Opciones: (1) En apps/mobile/.env define EXPO_PUBLIC_AUTH_REDIRECT_URI con el URI que muestra Expo (p. ej. exp://192.168.x.x:8081/--/auth/callback) y añade la misma URL en Supabase → Authentication → Redirect URLs; (2) o ejecuta npx expo start --tunnel y usa el exp://… que te indique; (3) en el emulador Android, adb reverse suele hacer que localhost funcione.",
    };
  }

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo,
      skipBrowserRedirect: true,
    },
  });

  if (error) return { error: error.message };
  if (!data?.url) return { error: "no_authorize_url" };

  /** Alinear redirect_to con el valor exacto (misma codificación que en Supabase Redirect URLs). */
  let authUrl = data.url;
  try {
    const u = new URL(authUrl);
    u.searchParams.set("redirect_to", redirectTo);
    authUrl = u.toString();
  } catch {
    /* seguir con data.url */
  }

  const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectTo);

  if (result.type === "cancel" || result.type === "dismiss") {
    return { error: "cancelled" };
  }

  if (result.type !== "success" || !("url" in result) || !result.url) {
    return { error: "unknown" };
  }

  return finishOAuthReturnUrl(result.url);
}
