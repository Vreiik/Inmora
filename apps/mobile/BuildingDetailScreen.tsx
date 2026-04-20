import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StarRow } from "./components/StarRow";
import { createBuildingDetailStyles } from "./buildingDetailStyles";
import {
  buildingAddressLine,
  buildingDisplayName,
  type BuildingRowLite,
} from "./lib/buildingDisplay";
import { supabase } from "./lib/supabase";
import { useTheme } from "./ThemeContext";

export type BuildingDetailScreenProps = {
  buildingId: string;
  onClose: () => void;
  isGuest?: boolean;
};

type BuildingRow = BuildingRowLite & {
  cover_image_url: string | null;
  region_code: string | null;
};

type ReviewRow = {
  id: string;
  rating: number;
  body: string;
  created_at: string;
  user_id: string;
};

type ExtraAddressRow = {
  id: string;
  commune: string;
  street: string;
  number: string;
};

type ConfirmRow = {
  id: string;
  user_id: string;
  extra_address_id: string | null;
};

type PhotoRow = {
  id: string;
  storage_path: string;
  user_id: string;
  created_at: string;
};

function initialsFromBuilding(b: {
  commune: string | null;
  street: string | null;
}) {
  const a = (b.street ?? "").trim().charAt(0) || "E";
  const c = (b.commune ?? "").trim().charAt(0) || "R";
  return (a + c).toUpperCase();
}

function publicUrlForStoragePath(path: string): string {
  if (!supabase) return "";
  const { data } = supabase.storage.from("building-photos").getPublicUrl(path);
  return data.publicUrl;
}

export function BuildingDetailScreen({
  buildingId,
  onClose,
  isGuest = false,
}: BuildingDetailScreenProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createBuildingDetailStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const scrollY = useRef(new Animated.Value(0)).current;
  const [scrollOffset, setScrollOffset] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [building, setBuilding] = useState<BuildingRow | null>(null);
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [profileNames, setProfileNames] = useState<Record<string, string>>({});
  const [extras, setExtras] = useState<ExtraAddressRow[]>([]);
  const [confirms, setConfirms] = useState<ConfirmRow[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [photos, setPhotos] = useState<PhotoRow[]>([]);
  const [photoBusy, setPhotoBusy] = useState(false);

  const [addCommune, setAddCommune] = useState("");
  const [addStreet, setAddStreet] = useState("");
  const [addNumber, setAddNumber] = useState("");
  const [addBusy, setAddBusy] = useState(false);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewBody, setReviewBody] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);

  const canContribute = Boolean(supabase && !isGuest && userId);

  const STICKY_MID = 36;
  const STICKY_END = 72;

  const stickyBgOpacity = useMemo(
    () =>
      scrollY.interpolate({
        inputRange: [0, 20, STICKY_END],
        outputRange: [0, 0.4, 1],
        extrapolate: "clamp",
      }),
    [scrollY],
  );

  const stickyContentOpacity = useMemo(
    () =>
      scrollY.interpolate({
        inputRange: [0, STICKY_MID, STICKY_END],
        outputRange: [0, 0.35, 1],
        extrapolate: "clamp",
      }),
    [scrollY],
  );

  const heroCloseOpacity = useMemo(
    () =>
      scrollY.interpolate({
        inputRange: [0, STICKY_MID, STICKY_END],
        outputRange: [1, 0.35, 0],
        extrapolate: "clamp",
      }),
    [scrollY],
  );

  const largeTitleOpacity = useMemo(
    () =>
      scrollY.interpolate({
        inputRange: [0, 28, 80],
        outputRange: [1, 0.75, 0],
        extrapolate: "clamp",
      }),
    [scrollY],
  );

  const largeTitleScale = useMemo(
    () =>
      scrollY.interpolate({
        inputRange: [0, 40, 100],
        outputRange: [1, 0.94, 0.88],
        extrapolate: "clamp",
      }),
    [scrollY],
  );

  const onScroll = useMemo(
    () =>
      Animated.event(
        [{ nativeEvent: { contentOffset: { y: scrollY } } }],
        {
          useNativeDriver: false,
          listener: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
            setScrollOffset(e.nativeEvent.contentOffset.y);
          },
        },
      ),
    [scrollY],
  );

  const load = useCallback(async () => {
    if (!supabase) {
      setError("Supabase no está configurado.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      setUserId(sessionData.session?.user?.id ?? null);

      const { data: b, error: eb } = await supabase
        .from("buildings")
        .select(
          "id, commune, street, number, commercial_name, no_commercial_name, cover_image_url, region_code",
        )
        .eq("id", buildingId)
        .maybeSingle();

      if (eb || !b) {
        setError(eb?.message ?? "No se encontró el edificio.");
        setBuilding(null);
        setLoading(false);
        return;
      }

      setBuilding(b as BuildingRow);

      const { data: ph, error: phErr } = await supabase
        .from("building_photos")
        .select("id, storage_path, user_id, created_at")
        .eq("building_id", buildingId)
        .order("created_at", { ascending: false });

      if (phErr) {
        setPhotos([]);
      } else {
        setPhotos((ph ?? []) as PhotoRow[]);
      }

      const { data: revs } = await supabase
        .from("building_reviews")
        .select("id, rating, body, created_at, user_id")
        .eq("building_id", buildingId)
        .order("created_at", { ascending: false });

      const list = (revs ?? []) as ReviewRow[];
      setReviews(list);

      const uids = Array.from(new Set(list.map((r) => r.user_id)));
      if (uids.length > 0) {
        const { data: profs } = await supabase
          .from("profiles")
          .select("id, full_name")
          .in("id", uids);
        const map: Record<string, string> = {};
        for (const p of profs ?? []) {
          if (p.id) map[p.id] = p.full_name?.trim() || "Usuario";
        }
        setProfileNames(map);
      } else {
        setProfileNames({});
      }

      const { data: ex } = await supabase
        .from("building_extra_addresses")
        .select("id, commune, street, number")
        .eq("building_id", buildingId)
        .order("created_at", { ascending: true });

      setExtras((ex ?? []) as ExtraAddressRow[]);

      const { data: cf } = await supabase
        .from("building_address_confirmations")
        .select("id, user_id, extra_address_id")
        .eq("building_id", buildingId);

      setConfirms((cf ?? []) as ConfirmRow[]);

      const mine = list.find((r) => r.user_id === sessionData.session?.user?.id);
      if (mine) {
        setReviewRating(mine.rating);
        setReviewBody(mine.body);
      } else {
        setReviewRating(5);
        setReviewBody("");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al cargar.");
    } finally {
      setLoading(false);
    }
  }, [buildingId]);

  useEffect(() => {
    void load();
  }, [load]);

  const photoUrls = useMemo(
    () =>
      photos.map((p) => ({
        ...p,
        url: publicUrlForStoragePath(p.storage_path) ?? "",
      })),
    [photos],
  );

  const avgRating = useMemo(() => {
    if (reviews.length === 0) return 0;
    const s = reviews.reduce((a, r) => a + r.rating, 0);
    return Math.round((s / reviews.length) * 10) / 10;
  }, [reviews]);

  const primaryConfirms = useMemo(
    () => confirms.filter((c) => c.extra_address_id == null),
    [confirms],
  );
  const primaryCount = useMemo(
    () => new Set(primaryConfirms.map((c) => c.user_id)).size,
    [primaryConfirms],
  );
  const userConfirmedPrimary = useMemo(
    () =>
      Boolean(userId && primaryConfirms.some((c) => c.user_id === userId)),
    [userId, primaryConfirms],
  );

  const countForExtra = useCallback(
    (extraId: string) =>
      new Set(
        confirms
          .filter((c) => c.extra_address_id === extraId)
          .map((c) => c.user_id),
      ).size,
    [confirms],
  );

  const userConfirmedExtra = useCallback(
    (extraId: string) =>
      Boolean(
        userId &&
          confirms.some(
            (c) => c.user_id === userId && c.extra_address_id === extraId,
          ),
      ),
    [userId, confirms],
  );

  const togglePrimaryConfirm = async () => {
    if (!supabase || !userId || !canContribute) return;
    try {
      if (userConfirmedPrimary) {
        const { error: delErr } = await supabase
          .from("building_address_confirmations")
          .delete()
          .eq("building_id", buildingId)
          .eq("user_id", userId)
          .is("extra_address_id", null);
        if (delErr) throw delErr;
      } else {
        const { error: insErr } = await supabase
          .from("building_address_confirmations")
          .insert({
            building_id: buildingId,
            user_id: userId,
            extra_address_id: null,
          });
        if (insErr) throw insErr;
      }
      await load();
    } catch (e) {
      Alert.alert(
        "No se pudo actualizar",
        e instanceof Error ? e.message : "Intenta de nuevo.",
      );
    }
  };

  const toggleExtraConfirm = async (extraId: string) => {
    if (!supabase || !userId || !canContribute) return;
    try {
      if (userConfirmedExtra(extraId)) {
        const { error: delErr } = await supabase
          .from("building_address_confirmations")
          .delete()
          .eq("user_id", userId)
          .eq("extra_address_id", extraId);
        if (delErr) throw delErr;
      } else {
        const { error: insErr } = await supabase
          .from("building_address_confirmations")
          .insert({
            building_id: buildingId,
            user_id: userId,
            extra_address_id: extraId,
          });
        if (insErr) throw insErr;
      }
      await load();
    } catch (e) {
      Alert.alert(
        "No se pudo actualizar",
        e instanceof Error ? e.message : "Intenta de nuevo.",
      );
    }
  };

  const submitExtraAddress = async () => {
    if (!supabase || !userId || !canContribute) return;
    const commune = addCommune.trim();
    const street = addStreet.trim();
    const number = addNumber.trim();
    if (!commune || !street || !number) {
      Alert.alert("Faltan datos", "Indica comuna, calle y número.");
      return;
    }
    setAddBusy(true);
    try {
      const { error: insErr } = await supabase
        .from("building_extra_addresses")
        .insert({
          building_id: buildingId,
          region_code: "RM",
          commune,
          street,
          number,
          created_by: userId,
        });
      if (insErr) {
        if (insErr.code === "23505") {
          Alert.alert(
            "Dirección ya registrada",
            "Esa dirección ya existe en el sistema (puede ser otra ficha o este mismo edificio).",
          );
        } else {
          throw insErr;
        }
        return;
      }
      setAddCommune("");
      setAddStreet("");
      setAddNumber("");
      await load();
    } catch (e) {
      Alert.alert(
        "Error",
        e instanceof Error ? e.message : "No se pudo añadir la dirección.",
      );
    } finally {
      setAddBusy(false);
    }
  };

  const submitReview = async () => {
    if (!supabase || !userId || !canContribute) return;
    const body = reviewBody.trim();
    if (body.length < 8) {
      Alert.alert("Comentario corto", "Escribe al menos 8 caracteres.");
      return;
    }
    setReviewBusy(true);
    try {
      const { error: upErr } = await supabase.from("building_reviews").upsert(
        {
          building_id: buildingId,
          user_id: userId,
          rating: reviewRating,
          body,
        },
        { onConflict: "building_id,user_id" },
      );
      if (upErr) throw upErr;
      await load();
    } catch (e) {
      Alert.alert(
        "No se pudo guardar",
        e instanceof Error ? e.message : "Intenta de nuevo.",
      );
    } finally {
      setReviewBusy(false);
    }
  };

  const pickAndUploadPhoto = async () => {
    if (!supabase || !userId || !canContribute) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        "Permisos",
        "Necesitamos acceso a la galería para añadir una foto.",
      );
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.88,
    });
    if (res.canceled || !res.assets[0]) return;
    setPhotoBusy(true);
    try {
      const uri = res.assets[0].uri;
      const lower = uri.toLowerCase();
      const ext = lower.endsWith(".png")
        ? "png"
        : lower.endsWith(".webp")
          ? "webp"
          : "jpg";
      const fileName = `${Date.now()}.${ext}`;
      const path = `${userId}/${buildingId}/${fileName}`;
      const response = await fetch(uri);
      const blob = await response.blob();
      const contentType =
        ext === "png"
          ? "image/png"
          : ext === "webp"
            ? "image/webp"
            : "image/jpeg";
      const { error: upErr } = await supabase.storage
        .from("building-photos")
        .upload(path, blob, { contentType, upsert: false });
      if (upErr) throw upErr;
      const { error: insErr } = await supabase.from("building_photos").insert({
        building_id: buildingId,
        user_id: userId,
        storage_path: path,
      });
      if (insErr) {
        await supabase.storage.from("building-photos").remove([path]);
        throw insErr;
      }
      await load();
    } catch (e) {
      Alert.alert(
        "No se pudo subir la foto",
        e instanceof Error ? e.message : "Intenta de nuevo.",
      );
    } finally {
      setPhotoBusy(false);
    }
  };

  const deletePhoto = async (row: PhotoRow & { url?: string }) => {
    const client = supabase;
    if (!client || !userId || row.user_id !== userId) return;
    Alert.alert(
      "Quitar foto",
      "¿Eliminar esta imagen de la galería?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            try {
              const { error: se } = await client.storage
                .from("building-photos")
                .remove([row.storage_path]);
              if (se) throw se;
              const { error: de } = await client
                .from("building_photos")
                .delete()
                .eq("id", row.id);
              if (de) throw de;
              await load();
            } catch (e) {
              Alert.alert(
                "No se pudo eliminar",
                e instanceof Error ? e.message : "Intenta de nuevo.",
              );
            }
          },
        },
      ],
    );
  };

  if (loading && !building) {
    return (
      <View style={styles.sheetRoot}>
        <View
          style={{
            paddingTop: insets.top,
            paddingHorizontal: 12,
            flexDirection: "row",
            justifyContent: "flex-end",
          }}
        >
          <TouchableOpacity
            onPress={onClose}
            style={styles.inlineCloseBtn}
            accessibilityRole="button"
            accessibilityLabel="Cerrar"
          >
            <Ionicons name="close" size={22} color={colors.text} />
          </TouchableOpacity>
        </View>
        <View style={styles.dragHandleWrap}>
          <View style={styles.dragHandle} />
        </View>
        <View style={styles.centerFill}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      </View>
    );
  }

  if (error || !building) {
    return (
      <View style={styles.sheetRoot}>
        <View
          style={{
            paddingTop: insets.top,
            paddingHorizontal: 12,
            flexDirection: "row",
            justifyContent: "flex-end",
          }}
        >
          <TouchableOpacity
            onPress={onClose}
            style={styles.inlineCloseBtn}
            accessibilityRole="button"
            accessibilityLabel="Cerrar"
          >
            <Ionicons name="close" size={22} color={colors.text} />
          </TouchableOpacity>
        </View>
        <View style={styles.dragHandleWrap}>
          <View style={styles.dragHandle} />
        </View>
        <View style={styles.centerFill}>
          <Text style={styles.errorText}>{error ?? "No disponible."}</Text>
        </View>
      </View>
    );
  }

  const title = buildingDisplayName(building);
  const primaryLine = buildingAddressLine(building);
  const cover = building.cover_image_url?.trim();
  const newestCommunity = photoUrls[0]?.url;
  const avatarUri = cover || newestCommunity || null;

  return (
    <View style={styles.sheetRoot}>
      <Animated.View
        pointerEvents={scrollOffset < 28 ? "none" : "box-none"}
        style={[
          styles.stickyHeaderShell,
          {
            height: insets.top + 44,
            paddingTop: insets.top,
          },
        ]}
      >
        <Animated.View
          pointerEvents="none"
          style={[styles.stickyHeaderBg, { opacity: stickyBgOpacity }]}
        />
        <View style={styles.stickyHeaderRow}>
          <Animated.Text
            style={[styles.stickyTitle, { opacity: stickyContentOpacity }]}
            numberOfLines={1}
          >
            {title}
          </Animated.Text>
          <Animated.View style={{ opacity: stickyContentOpacity }}>
            <TouchableOpacity
              onPress={onClose}
              style={styles.inlineCloseBtn}
              accessibilityRole="button"
              accessibilityLabel="Cerrar"
            >
              <Ionicons name="close" size={22} color={colors.text} />
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Animated.View>

      <Animated.ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top,
            paddingBottom: 40 + insets.bottom,
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
      >
        <View style={styles.dragHandleWrap}>
          <View style={styles.dragHandle} />
        </View>

        <View style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <Animated.View style={{ opacity: heroCloseOpacity }}>
              <TouchableOpacity
                onPress={onClose}
                style={styles.inlineCloseBtn}
                accessibilityRole="button"
                accessibilityLabel="Cerrar"
              >
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </Animated.View>
          </View>
          <View style={styles.avatarOuter}>
            <View style={styles.avatarInner}>
              {avatarUri ? (
                <Image
                  source={{ uri: avatarUri }}
                  style={styles.avatarImage}
                  resizeMode="cover"
                  accessibilityIgnoresInvertColors
                />
              ) : (
                <Text style={styles.avatarInitials}>
                  {initialsFromBuilding(building)}
                </Text>
              )}
            </View>
          </View>
          <Animated.Text
            style={[
              styles.title,
              {
                opacity: largeTitleOpacity,
                transform: [{ scale: largeTitleScale }],
              },
            ]}
            numberOfLines={4}
          >
            {title}
          </Animated.Text>
          <Text style={styles.subtitle}>{primaryLine}</Text>
          <Text style={styles.regionTag}>
            {(building.region_code ?? "RM") === "RM"
              ? "Región Metropolitana"
              : `Región ${building.region_code ?? ""}`}
          </Text>
        </View>

        <View style={styles.body}>
          <Text style={styles.sectionTitle}>Fotos</Text>
          <Text style={styles.galleryHint}>
            Imagen de perfil: la foto principal del edificio si existe; si no, la
            última foto aportada por la comunidad. Añade más ángulos del conjunto.
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.galleryScroll}
            contentContainerStyle={styles.galleryRow}
          >
            {canContribute ? (
              <TouchableOpacity
                style={styles.galleryAdd}
                onPress={() => void pickAndUploadPhoto()}
                disabled={photoBusy}
                activeOpacity={0.85}
              >
                <Ionicons
                  name="images-outline"
                  size={28}
                  color={colors.accent}
                />
                <Text style={styles.galleryAddLabel}>
                  {photoBusy ? "Subiendo…" : "Añadir"}
                </Text>
              </TouchableOpacity>
            ) : null}
            {photoUrls.map((p) => (
              <View key={p.id} style={styles.galleryThumbWrap}>
                {p.url ? (
                  <Image
                    source={{ uri: p.url }}
                    style={styles.galleryThumb}
                    resizeMode="cover"
                    accessibilityIgnoresInvertColors
                  />
                ) : null}
                {userId && p.user_id === userId ? (
                  <TouchableOpacity
                    style={styles.galleryRemove}
                    onPress={() => void deletePhoto(p)}
                    accessibilityRole="button"
                    accessibilityLabel="Eliminar foto"
                  >
                    <Ionicons name="close" size={16} color={colors.text} />
                  </TouchableOpacity>
                ) : null}
              </View>
            ))}
          </ScrollView>

          <View style={styles.wikiBox}>
            <Text style={styles.wikiTitle}>Información colaborativa</Text>
            <Text style={styles.wikiText}>
              La dirección principal de la ficha no se edita aquí directamente (evita
              cambios arbitrarios). En cambio, puedes confirmar que es correcta o añadir
              otro frente o acceso del mismo conjunto, como en Wikipedia.
            </Text>
          </View>

          <Text style={styles.sectionTitle}>Direcciones</Text>

          <View style={styles.addrCard}>
            <Text style={styles.addrLabel}>Dirección principal (ficha)</Text>
            <Text style={styles.addrLine}>{primaryLine}</Text>
            <View style={styles.addrMeta}>
              <Text style={styles.addrCount}>
                {primaryCount} confirmación
                {primaryCount === 1 ? "" : "es"}
              </Text>
              {canContribute ? (
                <TouchableOpacity
                  style={[
                    styles.addrBtn,
                    userConfirmedPrimary ? null : styles.addrBtnPrimary,
                  ]}
                  onPress={() => void togglePrimaryConfirm()}
                  activeOpacity={0.85}
                >
                  <Text
                    style={
                      userConfirmedPrimary
                        ? styles.addrBtnTextMuted
                        : styles.addrBtnText
                    }
                  >
                    {userConfirmedPrimary
                      ? "Quitar mi confirmación"
                      : "Confirmo que es correcta"}
                  </Text>
                </TouchableOpacity>
              ) : (
                <Text style={styles.guestHint}>
                  Inicia sesión para confirmar o añadir frentes.
                </Text>
              )}
            </View>
          </View>

          {extras.map((ex) => (
            <View key={ex.id} style={styles.addrCard}>
              <Text style={styles.addrLabel}>Otro frente / acceso</Text>
              <Text style={styles.addrLine}>
                {ex.commune} · {ex.street} {ex.number}
              </Text>
              <View style={styles.addrMeta}>
                <Text style={styles.addrCount}>
                  {countForExtra(ex.id)} confirmación
                  {countForExtra(ex.id) === 1 ? "" : "es"}
                </Text>
                {canContribute ? (
                  <TouchableOpacity
                    style={[
                      styles.addrBtn,
                      userConfirmedExtra(ex.id) ? null : styles.addrBtnPrimary,
                    ]}
                    onPress={() => void toggleExtraConfirm(ex.id)}
                    activeOpacity={0.85}
                  >
                    <Text
                      style={
                        userConfirmedExtra(ex.id)
                          ? styles.addrBtnTextMuted
                          : styles.addrBtnText
                      }
                    >
                      {userConfirmedExtra(ex.id)
                        ? "Quitar mi confirmación"
                        : "Confirmar este frente"}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          ))}

          {canContribute ? (
            <View style={styles.formBlock}>
              <Text style={styles.addrLabel}>Añadir otra dirección</Text>
              <Text style={[styles.wikiText, { marginBottom: 10 }]}>
                Si el conjunto tiene otro frente en otra calle, regístralo aquí. No debe
                duplicar una dirección que ya exista en otra ficha.
              </Text>
              <Text style={styles.formLabel}>Comuna</Text>
              <TextInput
                style={styles.input}
                value={addCommune}
                onChangeText={setAddCommune}
                placeholder="Ej: Las Condes"
                placeholderTextColor={colors.hint}
                editable={!addBusy}
              />
              <Text style={styles.formLabel}>Calle</Text>
              <TextInput
                style={styles.input}
                value={addStreet}
                onChangeText={setAddStreet}
                placeholder="Ej: San Isidro"
                placeholderTextColor={colors.hint}
                editable={!addBusy}
              />
              <Text style={styles.formLabel}>Número</Text>
              <TextInput
                style={styles.input}
                value={addNumber}
                onChangeText={setAddNumber}
                placeholder="Ej: 650"
                placeholderTextColor={colors.hint}
                keyboardType="number-pad"
                editable={!addBusy}
              />
              <TouchableOpacity
                style={[styles.primaryBtn, addBusy ? styles.primaryBtnDisabled : null]}
                onPress={() => void submitExtraAddress()}
                disabled={addBusy}
                activeOpacity={0.9}
              >
                <Text style={styles.primaryBtnText}>
                  {addBusy ? "Guardando…" : "Registrar dirección"}
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}

          <Text style={styles.sectionTitle}>Valoración</Text>
          <View style={styles.ratingRow}>
            {reviews.length > 0 ? (
              <>
                <Text style={styles.ratingBig}>{avgRating}</Text>
                <StarRow
                  count={Math.round(avgRating)}
                  color={colors.accent}
                  size={22}
                />
                <Text style={styles.addrCount}>
                  ({reviews.length} reseña{reviews.length === 1 ? "" : "s"})
                </Text>
              </>
            ) : (
              <Text style={styles.subtitle}>Aún no hay reseñas.</Text>
            )}
          </View>

          <Text style={styles.sectionTitle}>Comentarios</Text>
          {reviews.map((r) => (
            <View key={r.id} style={styles.reviewCard}>
              <View style={styles.reviewHead}>
                <Text style={styles.reviewName} numberOfLines={1}>
                  {profileNames[r.user_id] ?? "Usuario"}
                </Text>
                <StarRow count={r.rating} color={colors.accent} size={14} />
              </View>
              <Text style={styles.reviewBody}>{r.body}</Text>
              <Text style={styles.reviewDate}>
                {new Date(r.created_at).toLocaleDateString("es-CL")}
              </Text>
            </View>
          ))}

          {canContribute ? (
            <View style={styles.formBlock}>
              <Text style={styles.addrLabel}>
                Tu reseña (una por cuenta; se actualiza si vuelves a enviar)
              </Text>
              <Text style={styles.formLabel}>Calificación</Text>
              <View style={styles.starPickRow}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <TouchableOpacity
                    key={n}
                    onPress={() => setReviewRating(n)}
                    hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                  >
                    <Ionicons
                      name={n <= reviewRating ? "star" : "star-outline"}
                      size={28}
                      color={n <= reviewRating ? colors.accent : colors.muted}
                    />
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.formLabel}>Comentario</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={reviewBody}
                onChangeText={setReviewBody}
                placeholder="Ruido, administración, ascensores…"
                placeholderTextColor={colors.hint}
                multiline
                editable={!reviewBusy}
              />
              <TouchableOpacity
                style={[
                  styles.primaryBtn,
                  reviewBusy ? styles.primaryBtnDisabled : null,
                ]}
                onPress={() => void submitReview()}
                disabled={reviewBusy}
              >
                <Text style={styles.primaryBtnText}>
                  {reviewBusy ? "Publicando…" : "Publicar reseña"}
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <Text style={styles.guestHint}>
              Inicia sesión para dejar una valoración y comentario.
            </Text>
          )}
        </View>
      </Animated.ScrollView>
    </View>
  );
}
