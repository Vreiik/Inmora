import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import type { ThemeColors } from "./theme";
import { useTheme } from "./ThemeContext";
import {
  loadNotifications,
  markAllNotificationsRead,
  type InAppNotification,
} from "./notificationsStorage";

function createNotificationsStyles(c: ThemeColors) {
  return StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: c.bg,
      paddingHorizontal: 20,
    },
    topBar: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingBottom: 16,
    },
    backBtn: {
      width: 44,
      height: 44,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface2,
      alignItems: "center",
      justifyContent: "center",
    },
    title: {
      fontSize: 20,
      fontWeight: "700",
      color: c.text,
      letterSpacing: -0.3,
      flex: 1,
    },
    hint: {
      fontSize: 13,
      color: c.muted,
      lineHeight: 19,
      marginBottom: 16,
    },
    row: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 12,
      paddingVertical: 14,
      paddingHorizontal: 14,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface2,
      marginBottom: 10,
    },
    rowIcon: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 2,
    },
    rowBody: { flex: 1, minWidth: 0 },
    rowTitle: {
      fontSize: 15,
      fontWeight: "600",
      color: c.text,
    },
    rowMeta: {
      marginTop: 4,
    },
    time: {
      fontSize: 11,
      color: c.hint,
    },
    rowBodyText: {
      fontSize: 13,
      color: c.muted,
      marginTop: 6,
      lineHeight: 18,
    },
    empty: {
      alignItems: "center",
      paddingTop: 48,
      gap: 10,
    },
    emptyText: {
      fontSize: 15,
      color: c.muted,
      textAlign: "center",
    },
  });
}

function formatTimeLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Ahora";
  if (mins < 60) return `Hace ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Hace ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `Hace ${days} d`;
  return d.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  });
}

function targetIcon(
  target: InAppNotification["target"],
): keyof typeof Ionicons.glyphMap {
  if (target.type === "profile") return "person-outline";
  return "open-outline";
}

type NotificationsScreenProps = {
  onClose: () => void;
  /** Tras marcar todo leído al abrir la pantalla. */
  onUnreadCleared: () => void;
  /** Cierra la pantalla y abre búsqueda o perfil según el destino. */
  onNavigate: (n: InAppNotification) => void;
};

export function NotificationsScreen({
  onClose,
  onUnreadCleared,
  onNavigate,
}: NotificationsScreenProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createNotificationsStyles(colors), [colors]);
  const [items, setItems] = useState<InAppNotification[] | null>(null);

  const topInset =
    Platform.OS === "android"
      ? (RNStatusBar.currentHeight ?? 0) + 8
      : 52;

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await markAllNotificationsRead();
      if (!cancelled) onUnreadCleared();
      const list = await loadNotifications();
      if (!cancelled) setItems(list);
    })();
    return () => {
      cancelled = true;
    };
  }, [onUnreadCleared]);

  const onPressItem = useCallback(
    (n: InAppNotification) => {
      onNavigate(n);
    },
    [onNavigate],
  );

  const sorted = useMemo(() => {
    if (!items) return [];
    return [...items].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }, [items]);

  return (
    <View style={styles.root}>
      <View style={{ paddingTop: topInset }}>
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={onClose}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel="Cerrar notificaciones"
          >
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.title}>Notificaciones</Text>
        </View>
      </View>

      <Text style={styles.hint}>
        Toca una alerta para abrir la ficha o el perfil al que hace referencia.
      </Text>

      {items === null ? (
        <ActivityIndicator color={colors.accent} style={{ marginTop: 24 }} />
      ) : sorted.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="notifications-off-outline" size={40} color={colors.muted} />
          <Text style={styles.emptyText}>No hay notificaciones por ahora.</Text>
        </View>
      ) : (
        <FlatList
          data={sorted}
          keyExtractor={(n) => n.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 40 }}
          renderItem={({ item: n }) => (
            <TouchableOpacity
              style={styles.row}
              onPress={() => onPressItem(n)}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel={`${n.title}. ${n.body}`}
            >
              <View style={styles.rowIcon}>
                <Ionicons name={targetIcon(n.target)} size={20} color={colors.accent} />
              </View>
              <View style={styles.rowBody}>
                <Text style={styles.rowTitle} numberOfLines={2}>
                  {n.title}
                </Text>
                <View style={styles.rowMeta}>
                  <Text style={styles.time}>{formatTimeLabel(n.createdAt)}</Text>
                </View>
                <Text style={styles.rowBodyText} numberOfLines={3}>
                  {n.body}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}
