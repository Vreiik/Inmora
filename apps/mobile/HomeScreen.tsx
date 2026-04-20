import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import {
  FlatList,
  Image,
  Platform,
  ScrollView,
  StatusBar as RNStatusBar,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { StarRow } from "./components/StarRow";
import { buildingDisplayName } from "./lib/buildingDisplay";
import { supabase } from "./lib/supabase";
import { homeFeaturedFromSeed, RECENT } from "./mockBuildings";
import type { ProfileRef } from "./profileTypes";
import { createHomeStyles } from "./homeScreenStyles";
import { useTheme } from "./ThemeContext";

const CATEGORIES: {
  id: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { id: "edificios", label: "Edificios", icon: "business-outline" },
  { id: "constructoras", label: "Constructoras", icon: "hammer-outline" },
  { id: "inmobiliarias", label: "Inmobiliarias", icon: "home-outline" },
];

type HomeFeaturedItem = {
  key: string;
  buildingId?: string;
  name: string;
  address: string;
  commune: string;
  rating: number;
  reviews: number;
  image: string | null;
};

type HomeScreenProps = {
  /** Modo solo lectura: explorar sin cuenta (no persiste entre aperturas). */
  isGuest?: boolean;
  /** Alertas sin leer (centro de notificaciones). */
  notificationUnreadCount?: number;
  onOpenSearch: () => void;
  /** Pestaña perfil de usuario (cuenta). */
  onOpenProfile: () => void;
  onOpenNotifications: () => void;
  /** Perfil de catálogo (p. ej. edificio desde destacados). */
  onOpenCatalogProfile?: (ref: ProfileRef) => void;
};

export function HomeScreen({
  isGuest = false,
  notificationUnreadCount = 0,
  onOpenSearch,
  onOpenProfile,
  onOpenNotifications,
  onOpenCatalogProfile,
}: HomeScreenProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createHomeStyles(colors), [colors]);
  const [activeCategory, setActiveCategory] = useState("edificios");
  const [featuredList, setFeaturedList] = useState<HomeFeaturedItem[]>(() =>
    homeFeaturedFromSeed(),
  );

  useEffect(() => {
    if (!supabase) return;
    let cancelled = false;
    (async () => {
      const { data: buildings, error } = await supabase
        .from("buildings")
        .select(
          "id, commune, street, number, commercial_name, no_commercial_name, cover_image_url",
        )
        .order("created_at", { ascending: false })
        .limit(8);
      if (cancelled) return;
      if (error || !buildings?.length) {
        if (!cancelled) setFeaturedList(homeFeaturedFromSeed());
        return;
      }

      const { data: revs } = await supabase
        .from("building_reviews")
        .select("building_id, rating");
      const agg = new Map<string, { sum: number; n: number }>();
      for (const r of revs ?? []) {
        const bid = r.building_id as string;
        const cur = agg.get(bid) ?? { sum: 0, n: 0 };
        cur.sum += Number(r.rating);
        cur.n += 1;
        agg.set(bid, cur);
      }

      const rows: HomeFeaturedItem[] = buildings.map((b) => {
        const a = agg.get(b.id);
        const avg = a && a.n ? Math.round(a.sum / a.n) : 0;
        const row = {
          id: b.id,
          commune: b.commune,
          street: b.street,
          number: b.number,
          commercial_name: b.commercial_name,
          no_commercial_name: b.no_commercial_name,
        };
        return {
          key: `db-${b.id}`,
          buildingId: b.id,
          name: buildingDisplayName(row),
          address: [b.street, b.number].filter(Boolean).join(" "),
          commune: (b.commune ?? "").trim(),
          rating: Math.min(5, Math.max(0, avg)),
          reviews: a?.n ?? 0,
          image: b.cover_image_url?.trim() || null,
        };
      });
      if (!cancelled) setFeaturedList(rows);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const topInset =
    Platform.OS === "android"
      ? (RNStatusBar.currentHeight ?? 0) + 8
      : 52;

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingTop: topInset }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <View style={styles.logoRow}>
            <View style={styles.logoIconWrap}>
              <Ionicons name="layers-outline" size={22} color={colors.text} />
            </View>
            <Text style={styles.logoText}>Inmora</Text>
          </View>
          <View style={styles.topActions}>
            <View style={styles.notifBtnWrap}>
              <TouchableOpacity
                style={styles.iconBtn}
                activeOpacity={0.7}
                onPress={onOpenNotifications}
                accessibilityRole="button"
                accessibilityLabel="Notificaciones"
                accessibilityHint={
                  notificationUnreadCount > 0
                    ? `${notificationUnreadCount} sin leer`
                    : undefined
                }
              >
                <Ionicons
                  name="notifications-outline"
                  size={22}
                  color={colors.text}
                />
              </TouchableOpacity>
              {notificationUnreadCount > 0 ? (
                <View style={styles.notifBadge} pointerEvents="none">
                  <Text style={styles.notifBadgeText}>
                    {notificationUnreadCount > 99
                      ? "99+"
                      : String(notificationUnreadCount)}
                  </Text>
                </View>
              ) : null}
            </View>
            <TouchableOpacity
              style={styles.iconBtn}
              activeOpacity={0.7}
              onPress={onOpenProfile}
              accessibilityRole="button"
              accessibilityLabel="Perfil"
            >
              <Ionicons name="person-outline" size={22} color={colors.text} />
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity
          style={styles.searchEntry}
          onPress={onOpenSearch}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Abrir búsqueda"
        >
          <Ionicons name="search-outline" size={20} color={colors.muted} />
          <Text style={styles.searchEntryPlaceholder}>
            Buscar edificios, comuna o dirección…
          </Text>
        </TouchableOpacity>

        {isGuest ? (
          <View style={styles.guestBanner}>
            <Ionicons name="eye-outline" size={20} color={colors.accent} />
            <Text style={styles.guestBannerText}>
              Modo invitado: solo puedes mirar y buscar. Para comentar, valorar o
              guardar favoritos, inicia sesión con Google al cerrar la app o desde
              perfil → Ajustes.
            </Text>
          </View>
        ) : null}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {CATEGORIES.map((c) => {
            const active = c.id === activeCategory;
            return (
              <TouchableOpacity
                key={c.id}
                onPress={() => setActiveCategory(c.id)}
                activeOpacity={0.75}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Ionicons
                  name={c.icon}
                  size={18}
                  color={active ? colors.text : colors.muted}
                />
                <Text style={[styles.chipLabel, active && styles.chipLabelActive]}>
                  {c.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <Text style={styles.sectionTitle}>Valoraciones destacadas</Text>
        <FlatList
          horizontal
          data={featuredList}
          keyExtractor={(item) => item.key}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.featuredList}
          renderItem={({ item }) => {
            const open = () => {
              if (item.buildingId) {
                onOpenCatalogProfile?.({
                  kind: "building",
                  id: item.buildingId,
                });
              }
            };
            const inner = (
              <>
                {item.image ? (
                  <Image
                    source={{ uri: item.image }}
                    style={styles.featureImage}
                  />
                ) : (
                  <View
                    style={[
                      styles.featureImage,
                      {
                        backgroundColor: colors.surface2,
                        alignItems: "center",
                        justifyContent: "center",
                      },
                    ]}
                  >
                    <Ionicons
                      name="business-outline"
                      size={36}
                      color={colors.muted}
                    />
                  </View>
                )}
                <View style={styles.featureBody}>
                  <Text style={styles.featureName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={styles.featureAddr} numberOfLines={2}>
                    {item.address}
                  </Text>
                  <Text style={styles.featureComuna}>{item.commune}</Text>
                  <View style={styles.featureRatingRow}>
                    <StarRow
                      count={item.rating}
                      color={colors.accent}
                      size={13}
                    />
                    <Text style={styles.reviewCount}>({item.reviews})</Text>
                  </View>
                </View>
              </>
            );
            if (item.buildingId) {
              return (
                <TouchableOpacity
                  style={styles.featureCard}
                  onPress={open}
                  activeOpacity={0.88}
                  accessibilityRole="button"
                  accessibilityLabel={`Abrir ficha ${item.name}`}
                >
                  {inner}
                </TouchableOpacity>
              );
            }
            return <View style={styles.featureCard}>{inner}</View>;
          }}
        />

        <Text style={[styles.sectionTitle, styles.sectionSpaced]}>
          Actividad reciente
        </Text>
        <View style={styles.activityCard}>
          {RECENT.map((row) => (
            <View key={row.id} style={styles.activityRow}>
              <View style={styles.activityIcon}>
                <Ionicons name="location-outline" size={18} color={colors.muted} />
              </View>
              <View style={styles.activityTextCol}>
                <Text style={styles.activityName} numberOfLines={1}>
                  {row.name}
                </Text>
                <Text style={styles.activityDetail} numberOfLines={1}>
                  {row.commune} · {row.detail}
                </Text>
                <View style={styles.activityRatingRow}>
                  <StarRow count={row.rating} color={colors.accent} size={12} />
                  <Text style={styles.reviewCountSmall}>({row.reviews})</Text>
                </View>
              </View>
            </View>
          ))}
        </View>

        <View style={{ height: 32 }} />
      </ScrollView>
    </View>
  );
}
