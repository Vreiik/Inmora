import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEY = "@alc/in_app_notifications";

/** Destino al pulsar una notificación (demo hasta backend). */
export type NotificationTarget =
  | { type: "search"; query: string }
  | { type: "profile" };

export type InAppNotification = {
  id: string;
  title: string;
  body: string;
  /** ISO 8601 */
  createdAt: string;
  read: boolean;
  target: NotificationTarget;
};

function defaultInbox(): InAppNotification[] {
  const now = Date.now();
  return [
    {
      id: "n1",
      title: "Nueva reseña en un edificio que sigues",
      body: "Alguien valoró Edificio Luxor. Toca para ver la ficha.",
      createdAt: new Date(now - 1000 * 60 * 45).toISOString(),
      read: false,
      target: { type: "search", query: "Edificio Luxor" },
    },
    {
      id: "n2",
      title: "Respuesta a tu comentario",
      body: "Hay actividad en Torre Costanera. Abre la publicación.",
      createdAt: new Date(now - 1000 * 60 * 60 * 5).toISOString(),
      read: false,
      target: { type: "search", query: "Torre Costanera" },
    },
    {
      id: "n3",
      title: "Inmobiliaria actualizó información",
      body: "Inmobiliaria Horizonte RM tiene novedades en su perfil.",
      createdAt: new Date(now - 1000 * 60 * 60 * 26).toISOString(),
      read: false,
      target: { type: "search", query: "Inmobiliaria Horizonte RM" },
    },
    {
      id: "n4",
      title: "Recordatorio",
      body: "Completa tu perfil para recibir alertas personalizadas.",
      createdAt: new Date(now - 1000 * 60 * 60 * 72).toISOString(),
      read: true,
      target: { type: "profile" },
    },
  ];
}

function parseInbox(raw: string | null): InAppNotification[] | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as unknown;
    if (!Array.isArray(data)) return null;
    const out: InAppNotification[] = [];
    for (const row of data) {
      if (!row || typeof row !== "object") continue;
      const o = row as Record<string, unknown>;
      if (
        typeof o.id !== "string" ||
        typeof o.title !== "string" ||
        typeof o.body !== "string" ||
        typeof o.createdAt !== "string" ||
        typeof o.read !== "boolean" ||
        !o.target ||
        typeof o.target !== "object"
      ) {
        continue;
      }
      const t = o.target as Record<string, unknown>;
      if (t.type === "search" && typeof t.query === "string") {
        out.push({
          id: o.id,
          title: o.title,
          body: o.body,
          createdAt: o.createdAt,
          read: o.read,
          target: { type: "search", query: t.query },
        });
      } else if (t.type === "profile") {
        out.push({
          id: o.id,
          title: o.title,
          body: o.body,
          createdAt: o.createdAt,
          read: o.read,
          target: { type: "profile" },
        });
      }
    }
    return out.length ? out : null;
  } catch {
    return null;
  }
}

export async function loadNotifications(): Promise<InAppNotification[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    const parsed = parseInbox(raw);
    if (parsed) return parsed;
  } catch {
    /* ignore */
  }
  const initial = defaultInbox();
  await saveNotifications(initial);
  return initial;
}

export async function saveNotifications(items: InAppNotification[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

export function countUnread(items: InAppNotification[]): number {
  return items.filter((n) => !n.read).length;
}

export async function markAllNotificationsRead(): Promise<InAppNotification[]> {
  const items = await loadNotifications();
  const next = items.map((n) => ({ ...n, read: true }));
  await saveNotifications(next);
  return next;
}

export async function getUnreadNotificationCount(): Promise<number> {
  const items = await loadNotifications();
  return countUnread(items);
}
