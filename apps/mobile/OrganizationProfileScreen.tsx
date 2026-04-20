import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Platform,
  ScrollView,
  StatusBar as RNStatusBar,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { StarRow } from "./components/StarRow";
import { createBuildingDetailStyles } from "./buildingDetailStyles";
import { supabase } from "./lib/supabase";
import { useTheme } from "./ThemeContext";

type OrgKind = "agency" | "developer";

type AgencyRow = {
  id: string;
  name: string;
  coverage_area: string;
  description: string;
  cover_image_url: string | null;
  display_rating: number;
  reviews_count: number;
};

type DeveloperRow = {
  id: string;
  name: string;
  focus_area: string;
  description: string;
  cover_image_url: string | null;
  display_rating: number;
  reviews_count: number;
};

export type OrganizationProfileScreenProps = {
  kind: OrgKind;
  id: string;
  onClose: () => void;
};

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const a = parts[0]?.charAt(0) ?? "I";
  const b = parts[1]?.charAt(0) ?? parts[0]?.charAt(1) ?? "M";
  return (a + b).toUpperCase().slice(0, 2);
}

export function OrganizationProfileScreen({
  kind,
  id,
  onClose,
}: OrganizationProfileScreenProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createBuildingDetailStyles(colors), [colors]);
  const topInset =
    Platform.OS === "android" ? (RNStatusBar.currentHeight ?? 0) + 8 : 52;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [agency, setAgency] = useState<AgencyRow | null>(null);
  const [developer, setDeveloper] = useState<DeveloperRow | null>(null);

  const load = useCallback(async () => {
    if (!supabase) {
      setError("Supabase no está configurado.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      if (kind === "agency") {
        const { data, error: qe } = await supabase
          .from("agencies")
          .select(
            "id, name, coverage_area, description, cover_image_url, display_rating, reviews_count",
          )
          .eq("id", id)
          .maybeSingle();
        if (qe) throw qe;
        if (!data) {
          setError("No se encontró esta inmobiliaria.");
          setAgency(null);
        } else {
          setAgency(data as AgencyRow);
        }
        setDeveloper(null);
      } else {
        const { data, error: qe } = await supabase
          .from("developers")
          .select(
            "id, name, focus_area, description, cover_image_url, display_rating, reviews_count",
          )
          .eq("id", id)
          .maybeSingle();
        if (qe) throw qe;
        if (!data) {
          setError("No se encontró esta constructora.");
          setDeveloper(null);
        } else {
          setDeveloper(data as DeveloperRow);
        }
        setAgency(null);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al cargar.");
    } finally {
      setLoading(false);
    }
  }, [id, kind]);

  useEffect(() => {
    void load();
  }, [load]);

  const title = kind === "agency" ? agency?.name : developer?.name;
  const subtitle =
    kind === "agency" ? agency?.coverage_area : developer?.focus_area;
  const desc =
    kind === "agency" ? agency?.description : developer?.description;
  const rating =
    kind === "agency"
      ? agency?.display_rating ?? 0
      : developer?.display_rating ?? 0;
  const reviews =
    kind === "agency"
      ? agency?.reviews_count ?? 0
      : developer?.reviews_count ?? 0;
  const cover =
    kind === "agency" ? agency?.cover_image_url : developer?.cover_image_url;

  const badge = kind === "agency" ? "Inmobiliaria" : "Constructora";

  if (loading && !agency && !developer) {
    return (
      <View style={[styles.modalRoot, { paddingTop: topInset }]}>
        <View style={styles.headerBar}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Cerrar"
          >
            <Ionicons name="close" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>
            Perfil
          </Text>
        </View>
        <View style={styles.centerFill}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      </View>
    );
  }

  if (error || !title) {
    return (
      <View style={[styles.modalRoot, { paddingTop: topInset }]}>
        <View style={styles.headerBar}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Cerrar"
          >
            <Ionicons name="close" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>
            Perfil
          </Text>
        </View>
        <View style={styles.centerFill}>
          <Text style={styles.errorText}>{error ?? "No disponible."}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.modalRoot, { paddingTop: topInset }]}>
      <View style={styles.headerBar}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Cerrar"
        >
          <Ionicons name="close" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {title}
        </Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.banner}>
          {cover?.trim() ? (
            <Image
              source={{ uri: cover }}
              style={styles.bannerImage}
              resizeMode="cover"
              accessibilityIgnoresInvertColors
            />
          ) : (
            <Text style={styles.bannerInitials}>{initials(title)}</Text>
          )}
        </View>

        <View style={styles.body}>
          <Text style={styles.regionTag}>{badge}</Text>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? (
            <Text style={styles.subtitle}>{subtitle}</Text>
          ) : null}

          <View style={styles.wikiBox}>
            <Text style={styles.wikiTitle}>Sobre este perfil</Text>
            <Text style={styles.wikiText}>
              {desc?.trim() ||
                "Ficha de catálogo. Las valoraciones agregadas son orientativas hasta integrar reseñas por usuario."}
            </Text>
          </View>

          <Text style={styles.sectionTitle}>Valoración</Text>
          <View style={styles.ratingRow}>
            <Text style={styles.ratingBig}>
              {reviews > 0 ? String(rating) : "—"}
            </Text>
            {reviews > 0 ? (
              <>
                <StarRow
                  count={Math.min(5, Math.max(0, Math.round(rating)))}
                  color={colors.accent}
                  size={22}
                />
                <Text style={styles.addrCount}>
                  ({reviews} valoración{reviews === 1 ? "" : "es"})
                </Text>
              </>
            ) : (
              <Text style={styles.subtitle}>Sin valoraciones aún.</Text>
            )}
          </View>

        </View>
      </ScrollView>
    </View>
  );
}
