export type ThemeMode = "light" | "dark";

export type ThemeColors = {
  bg: string;
  surface: string;
  surface2: string;
  border: string;
  accent: string;
  accentMuted: string;
  text: string;
  muted: string;
  glow: string;
  hint: string;
  statusBarStyle: "light" | "dark";
};

export const darkColors: ThemeColors = {
  bg: "#060807",
  surface: "#121514",
  surface2: "#1a1f1c",
  /** Contorno tenue alineado al verde menta del acento (no gris neutro). */
  border: "rgba(110, 231, 183, 0.28)",
  accent: "#6ee7b7",
  accentMuted: "rgba(110, 231, 183, 0.35)",
  text: "#f4f4f5",
  muted: "#9ca3af",
  glow: "rgba(52, 211, 153, 0.12)",
  hint: "rgba(156, 163, 175, 0.45)",
  statusBarStyle: "light",
};

export const lightColors: ThemeColors = {
  bg: "#f4f4f5",
  surface: "#ffffff",
  surface2: "#ececee",
  /** Verde grisáceo suave, mismo matiz que el acento teal. */
  border: "rgba(15, 118, 110, 0.34)",
  accent: "#0f766e",
  accentMuted: "rgba(15, 118, 110, 0.22)",
  text: "#18181b",
  muted: "#71717a",
  glow: "rgba(15, 118, 110, 0.08)",
  hint: "rgba(113, 113, 122, 0.55)",
  statusBarStyle: "dark",
};

export function paletteFor(mode: ThemeMode): ThemeColors {
  return mode === "dark" ? darkColors : lightColors;
}
