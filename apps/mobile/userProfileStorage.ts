import AsyncStorage from "@react-native-async-storage/async-storage";
import type { User } from "@supabase/supabase-js";

const KEY_GOOGLE_PROFILE = "@alc/user_google_profile";
const KEY_DISPLAY_OVERRIDE = "@alc/user_display_name_override";

/** Valores demo hasta conectar OAuth con Google. */
export const DEMO_GOOGLE_PROFILE = {
  displayName: "Ana Gómez",
  email: "ana.gomez@gmail.com",
} as const;

export type GoogleProfile = {
  displayName: string;
  email: string;
};

export async function loadGoogleProfile(): Promise<GoogleProfile> {
  try {
    const raw = await AsyncStorage.getItem(KEY_GOOGLE_PROFILE);
    if (raw) {
      const p = JSON.parse(raw) as unknown;
      if (
        p &&
        typeof p === "object" &&
        typeof (p as GoogleProfile).displayName === "string" &&
        typeof (p as GoogleProfile).email === "string"
      ) {
        return p as GoogleProfile;
      }
    }
  } catch {
    /* ignore */
  }
  await saveGoogleProfile(DEMO_GOOGLE_PROFILE);
  return { ...DEMO_GOOGLE_PROFILE };
}

export async function saveGoogleProfile(profile: GoogleProfile): Promise<void> {
  await AsyncStorage.setItem(KEY_GOOGLE_PROFILE, JSON.stringify(profile));
}

/** Sincroniza nombre y correo desde la sesión de Supabase (Google). */
export async function syncProfileFromSupabaseUser(user: User): Promise<void> {
  const meta = user.user_metadata as Record<string, unknown> | undefined;
  const fromMeta =
    (typeof meta?.full_name === "string" && meta.full_name.trim()) ||
    (typeof meta?.name === "string" && meta.name.trim()) ||
    "";
  const displayName =
    fromMeta ||
    user.email?.split("@")[0]?.trim() ||
    "Usuario";
  const email = user.email ?? "";
  await saveGoogleProfile({ displayName, email });
}

/**
 * Clave heredada: antes el modo invitado se persistía entre aperturas.
 * Ya no se escribe "1"; solo se borra al iniciar para migrar dispositivos viejos.
 */
export const GUEST_SESSION_KEY = "@alc_pref_guest_session";

export async function setGuestSession(enabled: boolean): Promise<void> {
  if (enabled) return;
  await AsyncStorage.removeItem(GUEST_SESSION_KEY);
}

export async function loadDisplayNameOverride(): Promise<string | null> {
  try {
    const v = await AsyncStorage.getItem(KEY_DISPLAY_OVERRIDE);
    const t = v?.trim();
    return t ? t : null;
  } catch {
    return null;
  }
}

export async function saveDisplayNameOverride(name: string | null): Promise<void> {
  if (!name?.trim()) {
    await AsyncStorage.removeItem(KEY_DISPLAY_OVERRIDE);
    return;
  }
  await AsyncStorage.setItem(KEY_DISPLAY_OVERRIDE, name.trim());
}

export function shownDisplayName(
  google: GoogleProfile,
  override: string | null,
): string {
  const o = override?.trim();
  return o || google.displayName;
}
