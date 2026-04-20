import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  BackHandler,
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  StatusBar as RNStatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { StarRow } from "./components/StarRow";
import {
  MOCK_PROFILE_FAVORITES,
  MOCK_PROFILE_MY_REVIEWS,
  type ProfileFavorite,
} from "./profilePersonalMocks";
import {
  loadDisplayNameOverride,
  loadGoogleProfile,
  saveDisplayNameOverride,
  shownDisplayName,
  type GoogleProfile,
} from "./userProfileStorage";
import {
  loadPushNotificationsEnabled,
  savePushNotificationsEnabled,
} from "./settingsStorage";
import type { ThemeColors } from "./theme";
import { useTheme } from "./ThemeContext";

type ProfileScreenProps = {
  /** Sin sesión Google: solo lectura y sin persistir al cerrar la app. */
  isGuest: boolean;
  onClose: () => void;
  isActive: boolean;
  /** Abre la búsqueda con el texto indicado (ficha / publicación original). */
  onOpenInSearch: (query: string) => void;
  /** Vuelve a la pantalla de bienvenida (cerrar sesión o salir de modo invitado). */
  onExitToWelcome?: () => void | Promise<void>;
};

type InnerView = "main" | "favorites" | "reviews" | "settings" | "editName";

const FAVORITE_KIND_ICON: Record<
  ProfileFavorite["kind"],
  keyof typeof Ionicons.glyphMap
> = {
  building: "business-outline",
  agency: "briefcase-outline",
  developer: "hammer-outline",
};

function createProfileStyles(c: ThemeColors) {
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
    scroll: { flex: 1 },
    scrollContent: { paddingBottom: 40 },
    avatarWrap: {
      alignSelf: "center",
      marginTop: 8,
      marginBottom: 20,
    },
    avatar: {
      width: 88,
      height: 88,
      borderRadius: 44,
      backgroundColor: c.surface2,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: "center",
      justifyContent: "center",
    },
    /** Mismo tamaño que avatar; acento para distinguir sesiones invitadas. */
    avatarGuest: {
      backgroundColor: c.accentMuted,
      borderColor: c.accent,
      borderWidth: 2,
    },
    nameRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 4,
      paddingHorizontal: 12,
      alignSelf: "center",
      maxWidth: "100%",
    },
    nameText: {
      fontSize: 22,
      fontWeight: "700",
      color: c.text,
      textAlign: "center",
      flexShrink: 1,
      maxWidth: "88%",
    },
    nameEditIconBtn: {
      padding: 6,
      marginLeft: 2,
    },
    email: {
      fontSize: 15,
      color: c.muted,
      textAlign: "center",
      marginTop: 6,
    },
    gmailHint: {
      fontSize: 11,
      color: c.hint,
      textAlign: "center",
      marginTop: 4,
      lineHeight: 16,
    },
    sectionLabel: {
      fontSize: 11,
      fontWeight: "700",
      letterSpacing: 0.8,
      color: c.muted,
      textTransform: "uppercase",
      marginTop: 28,
      marginBottom: 10,
    },
    card: {
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface2,
      overflow: "hidden",
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingVertical: 14,
      paddingHorizontal: 16,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.border,
    },
    rowLast: {
      borderBottomWidth: 0,
    },
    rowLeft: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      flex: 1,
      minWidth: 0,
    },
    rowTitle: {
      fontSize: 16,
      fontWeight: "600",
      color: c.text,
    },
    rowSub: {
      fontSize: 12,
      color: c.muted,
      marginTop: 2,
    },
    footNote: {
      fontSize: 12,
      color: c.hint,
      lineHeight: 18,
      marginTop: 24,
      textAlign: "center",
    },
    privacyBanner: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 10,
      padding: 14,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
      marginBottom: 16,
    },
    privacyBannerText: {
      flex: 1,
      fontSize: 13,
      lineHeight: 19,
      color: c.muted,
    },
    listItem: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 12,
      paddingVertical: 14,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.border,
    },
    listItemLast: {
      borderBottomWidth: 0,
    },
    listIconBox: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: c.surface2,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: "center",
      justifyContent: "center",
    },
    listBody: { flex: 1, minWidth: 0 },
    listTitle: {
      fontSize: 15,
      fontWeight: "700",
      color: c.text,
    },
    listSubtitle: {
      fontSize: 13,
      color: c.muted,
      marginTop: 3,
      lineHeight: 18,
    },
    listMeta: {
      fontSize: 11,
      color: c.hint,
      marginTop: 6,
      fontWeight: "600",
    },
    listTapHint: {
      fontSize: 11,
      color: c.accent,
      marginTop: 8,
      fontWeight: "600",
    },
    reviewExcerpt: {
      fontSize: 13,
      color: c.text,
      lineHeight: 19,
      marginTop: 8,
      opacity: 0.92,
    },
    reviewMetaRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: 10,
    },
    emptyHint: {
      fontSize: 14,
      color: c.muted,
      textAlign: "center",
      paddingVertical: 32,
      lineHeight: 21,
    },
    editHint: {
      fontSize: 13,
      color: c.muted,
      lineHeight: 20,
      marginBottom: 16,
    },
    textInput: {
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 14,
      paddingHorizontal: 14,
      paddingVertical: Platform.OS === "ios" ? 14 : 10,
      fontSize: 16,
      color: c.text,
      backgroundColor: c.surface2,
      marginBottom: 16,
    },
    btnPrimary: {
      backgroundColor: c.accent,
      paddingVertical: 14,
      borderRadius: 14,
      alignItems: "center",
      marginBottom: 10,
    },
    btnPrimaryText: {
      color: "#ffffff",
      fontWeight: "700",
      fontSize: 16,
    },
    btnGhost: {
      paddingVertical: 14,
      alignItems: "center",
      marginBottom: 8,
    },
    btnGhostText: {
      color: c.accent,
      fontWeight: "600",
      fontSize: 15,
    },
    dangerZone: {
      marginTop: 20,
      paddingTop: 8,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: c.border,
    },
    dangerBtn: {
      paddingVertical: 14,
      alignItems: "center",
    },
    dangerBtnText: {
      color: "#f87171",
      fontWeight: "700",
      fontSize: 15,
    },
  });
}

export function ProfileScreen({
  isGuest,
  onClose,
  isActive,
  onOpenInSearch,
  onExitToWelcome,
}: ProfileScreenProps) {
  const { colors, mode, setMode } = useTheme();
  const styles = useMemo(() => createProfileStyles(colors), [colors]);
  const [innerView, setInnerView] = useState<InnerView>("main");
  const [google, setGoogle] = useState<GoogleProfile | null>(null);
  const [nameOverride, setNameOverride] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");
  const [pushEnabled, setPushEnabled] = useState(true);

  const refreshIdentity = useCallback(async () => {
    const g = await loadGoogleProfile();
    const o = await loadDisplayNameOverride();
    setGoogle(g);
    setNameOverride(o);
  }, []);

  useEffect(() => {
    void refreshIdentity();
  }, [refreshIdentity]);

  useEffect(() => {
    void loadPushNotificationsEnabled().then(setPushEnabled);
  }, []);

  useEffect(() => {
    if (!isActive) setInnerView("main");
  }, [isActive]);

  useEffect(() => {
    if (innerView === "editName" && google) {
      setDraftName(shownDisplayName(google, nameOverride));
    }
  }, [innerView, google, nameOverride]);

  useEffect(() => {
    if (isGuest && innerView === "editName") setInnerView("main");
  }, [isGuest, innerView]);

  const guestOnlyAlert = useCallback(() => {
    Alert.alert(
      "Modo invitado",
      "Para favoritos, reseñas, comentarios o valoraciones necesitas iniciar sesión con Google. Ve a Ajustes → Iniciar sesión.",
      [{ text: "Entendido" }],
    );
  }, []);

  const topInset =
    Platform.OS === "android"
      ? (RNStatusBar.currentHeight ?? 0) + 8
      : 52;

  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  const goBack = useCallback(() => {
    if (innerView !== "main") {
      setInnerView("main");
      return;
    }
    handleClose();
  }, [innerView, handleClose]);

  useEffect(() => {
    if (!isActive || Platform.OS !== "android") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      goBack();
      return true;
    });
    return () => sub.remove();
  }, [isActive, goBack]);

  const screenTitle =
    innerView === "favorites"
      ? "Favoritos"
      : innerView === "reviews"
        ? "Mis reseñas"
        : innerView === "settings"
          ? "Configuración"
          : innerView === "editName"
            ? "Tu nombre"
            : "Perfil";

  const displayName = isGuest
    ? "Invitado"
    : google !== null
      ? shownDisplayName(google, nameOverride)
      : "…";
  const email = isGuest ? "" : (google?.email ?? "");

  const saveEditedName = async () => {
    const t = draftName.trim();
    await saveDisplayNameOverride(t.length ? t : null);
    await refreshIdentity();
    setInnerView("main");
  };

  const resetNameToGoogle = async () => {
    await saveDisplayNameOverride(null);
    await refreshIdentity();
    setInnerView("main");
  };

  const confirmDeleteAccount = () => {
    Alert.alert(
      "Eliminar cuenta",
      "Esta acción es permanente: se borrarán favoritos, reseñas y datos asociados a tu cuenta cuando exista backend. ¿Continuar?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: () => {
            Alert.alert(
              "Demo",
              "Aquí irá la solicitud real al servidor. Por ahora no se elimina nada.",
            );
          },
        },
      ],
    );
  };

  const openSystemNotificationSettings = () => {
    void Linking.openSettings();
  };

  const renderFavoritesList = () => {
    if (MOCK_PROFILE_FAVORITES.length === 0) {
      return (
        <Text style={styles.emptyHint}>
          Aún no tienes favoritos guardados. Marca edificios o cuentas con la
          estrella cuando navegues por la app.
        </Text>
      );
    }
    return MOCK_PROFILE_FAVORITES.map((item, index) => (
      <TouchableOpacity
        key={item.id}
        style={[
          styles.listItem,
          index === MOCK_PROFILE_FAVORITES.length - 1 && styles.listItemLast,
        ]}
        activeOpacity={0.75}
        onPress={() => onOpenInSearch(item.openQuery)}
        accessibilityRole="button"
        accessibilityLabel={`Abrir ${item.title} en búsqueda`}
      >
        <View style={styles.listIconBox}>
          <Ionicons
            name={FAVORITE_KIND_ICON[item.kind]}
            size={20}
            color={colors.muted}
          />
        </View>
        <View style={styles.listBody}>
          <Text style={styles.listTitle} numberOfLines={2}>
            {item.title}
          </Text>
          <Text style={styles.listSubtitle} numberOfLines={2}>
            {item.subtitle}
          </Text>
          <Text style={styles.listMeta}>Guardado el {item.savedAt}</Text>
          <Text style={styles.listTapHint}>Toca para ver en búsqueda</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.muted} />
      </TouchableOpacity>
    ));
  };

  const renderReviewsList = () => {
    if (MOCK_PROFILE_MY_REVIEWS.length === 0) {
      return (
        <Text style={styles.emptyHint}>
          Cuando publiques una reseña, aparecerá aquí. Nadie más ve este listado.
        </Text>
      );
    }
    return MOCK_PROFILE_MY_REVIEWS.map((item, index) => (
      <TouchableOpacity
        key={item.id}
        style={[
          styles.listItem,
          index === MOCK_PROFILE_MY_REVIEWS.length - 1 && styles.listItemLast,
        ]}
        activeOpacity={0.75}
        onPress={() => onOpenInSearch(item.openQuery)}
        accessibilityRole="button"
        accessibilityLabel={`Abrir reseña de ${item.targetTitle}`}
      >
        <View style={styles.listBody}>
          <Text style={styles.listTitle} numberOfLines={2}>
            {item.targetTitle}
          </Text>
          <Text style={styles.listSubtitle} numberOfLines={1}>
            {item.targetSubtitle}
          </Text>
          <Text style={styles.reviewExcerpt} numberOfLines={4}>
            {item.excerpt}
          </Text>
          <View style={styles.reviewMetaRow}>
            <StarRow count={item.rating} color={colors.accent} size={14} />
            <Text style={styles.listMeta}>{item.postedAt}</Text>
          </View>
          <Text style={styles.listTapHint}>Toca para ir a la publicación</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.muted} />
      </TouchableOpacity>
    ));
  };

  const renderSettings = () => (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.editHint}>
        Ajustes del dispositivo y de la app. Las notificaciones del sistema se
        gestionan en los ajustes del teléfono.
      </Text>

      <Text style={styles.sectionLabel}>Apariencia</Text>
      <View style={styles.card}>
        <View style={[styles.row, styles.rowLast]}>
          <View style={styles.rowLeft}>
            <Ionicons name="moon-outline" size={22} color={colors.text} />
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Modo oscuro</Text>
              <Text style={styles.rowSub}>
                {mode === "dark" ? "Activado" : "Desactivado (tema claro)"}
              </Text>
            </View>
          </View>
          <Switch
            value={mode === "dark"}
            onValueChange={(on) => setMode(on ? "dark" : "light")}
            trackColor={{ false: colors.border, true: colors.accentMuted }}
            thumbColor={mode === "dark" ? colors.accent : colors.surface}
          />
        </View>
      </View>

      <Text style={styles.sectionLabel}>Notificaciones</Text>
      <View style={styles.card}>
        <TouchableOpacity
          style={styles.row}
          activeOpacity={0.7}
          onPress={openSystemNotificationSettings}
        >
          <View style={styles.rowLeft}>
            <Ionicons name="settings-outline" size={22} color={colors.text} />
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Ajustes del sistema</Text>
              <Text style={styles.rowSub}>
                Sonido, banners y permisos de la app en el teléfono
              </Text>
            </View>
          </View>
          <Ionicons name="open-outline" size={20} color={colors.muted} />
        </TouchableOpacity>
        <View style={[styles.row, styles.rowLast]}>
          <View style={styles.rowLeft}>
            <Ionicons name="notifications-outline" size={22} color={colors.text} />
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Notificaciones push</Text>
              <Text style={styles.rowSub}>
                Alertas de la app (se guarda en este dispositivo)
              </Text>
            </View>
          </View>
          <Switch
            value={pushEnabled}
            onValueChange={(on) => {
              setPushEnabled(on);
              void savePushNotificationsEnabled(on);
            }}
            trackColor={{ false: colors.border, true: colors.accentMuted }}
            thumbColor={pushEnabled ? colors.accent : colors.surface}
          />
        </View>
      </View>

      {onExitToWelcome ? (
        <>
          <Text style={styles.sectionLabel}>Cuenta</Text>
          <View style={styles.card}>
            <TouchableOpacity
              style={[styles.row, styles.rowLast]}
              activeOpacity={0.7}
              onPress={() => void Promise.resolve(onExitToWelcome())}
            >
              <View style={styles.rowLeft}>
                <Ionicons
                  name={isGuest ? "logo-google" : "log-out-outline"}
                  size={22}
                  color={colors.text}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>
                    {isGuest
                      ? "Iniciar sesión con Google"
                      : "Cerrar sesión o volver al acceso"}
                  </Text>
                  <Text style={styles.rowSub}>
                    {isGuest
                      ? "Vuelve a la pantalla de acceso para usar tu cuenta"
                      : "Pantalla de bienvenida e inicio con Google"}
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            </TouchableOpacity>
          </View>
        </>
      ) : null}

      {!isGuest ? (
        <View style={styles.dangerZone}>
          <TouchableOpacity style={styles.dangerBtn} onPress={confirmDeleteAccount}>
            <Text style={styles.dangerBtnText}>Eliminar cuenta</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </ScrollView>
  );

  const renderEditName = () => (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.editHint}>
        Por defecto usamos el nombre de tu cuenta de Google (como en Gmail).
        Puedes poner otro nombre visible; si lo borras todo y guardas, volverá
        el de Google.
      </Text>
      <TextInput
        style={styles.textInput}
        value={draftName}
        onChangeText={setDraftName}
        placeholder="Nombre visible"
        placeholderTextColor={colors.muted}
        autoCapitalize="words"
        autoCorrect={false}
      />
      <TouchableOpacity style={styles.btnPrimary} onPress={() => void saveEditedName()}>
        <Text style={styles.btnPrimaryText}>Guardar</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.btnGhost} onPress={() => void resetNameToGoogle()}>
        <Text style={styles.btnGhostText}>Usar solo nombre de Google</Text>
      </TouchableOpacity>
    </ScrollView>
  );

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={{ paddingTop: topInset }}>
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={goBack}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel={
              innerView === "main" ? "Volver al inicio" : "Volver"
            }
          >
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.title}>{screenTitle}</Text>
        </View>
      </View>

      {innerView === "main" ? (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.avatarWrap}>
            <View style={[styles.avatar, isGuest && styles.avatarGuest]}>
              <Ionicons
                name={isGuest ? "ticket-outline" : "person"}
                size={isGuest ? 44 : 40}
                color={isGuest ? colors.accent : colors.muted}
              />
            </View>
          </View>
          <View style={styles.nameRow}>
            <Text style={styles.nameText} numberOfLines={1}>
              {displayName}
            </Text>
            {isGuest ? (
              <View style={styles.nameEditIconBtn} accessibilityElementsHidden>
                <Ionicons name="eye-outline" size={20} color={colors.hint} />
              </View>
            ) : (
              <TouchableOpacity
                style={styles.nameEditIconBtn}
                onPress={() => setInnerView("editName")}
                hitSlop={{ top: 10, bottom: 10, left: 6, right: 10 }}
                accessibilityRole="button"
                accessibilityLabel="Editar nombre visible"
              >
                <Ionicons name="create-outline" size={20} color={colors.muted} />
              </TouchableOpacity>
            )}
          </View>
          {email ? <Text style={styles.email}>{email}</Text> : null}
          <Text
            style={[styles.gmailHint, !email && { marginTop: 10 }]}
          >
            {isGuest
              ? "Modo invitado: solo lectura hasta que inicies sesión con Google."
              : "Por defecto se usa el nombre de tu cuenta Google; el lápiz permite cambiar solo cómo te muestran en la app."}
          </Text>

          <Text style={styles.sectionLabel}>Solo para ti</Text>
          <Text
            style={[styles.rowSub, { marginTop: -4, marginBottom: 10 }]}
          >
            {isGuest
              ? "Favoritos y reseñas requieren cuenta. Inicia sesión en Ajustes."
              : "Favoritos e historial de reseñas no son públicos: solo los ves tú en este dispositivo (con sesión, también en tu cuenta)."}
          </Text>
          <View style={styles.card}>
            <TouchableOpacity
              style={styles.row}
              activeOpacity={0.7}
              onPress={() =>
                isGuest ? guestOnlyAlert() : setInnerView("favorites")
              }
              accessibilityRole="button"
              accessibilityLabel="Ver favoritos"
            >
              <View style={styles.rowLeft}>
                <Ionicons name="heart-outline" size={22} color={colors.text} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>Favoritos</Text>
                  <Text style={styles.rowSub}>
                    Edificios, inmobiliarias o constructoras que marcaste
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.muted} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.row, styles.rowLast]}
              activeOpacity={0.7}
              onPress={() =>
                isGuest ? guestOnlyAlert() : setInnerView("reviews")
              }
              accessibilityRole="button"
              accessibilityLabel="Ver historial de reseñas"
            >
              <View style={styles.rowLeft}>
                <Ionicons name="chatbox-outline" size={22} color={colors.text} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>Mis reseñas</Text>
                  <Text style={styles.rowSub}>
                    Historial de opiniones que publicaste (privado)
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.muted} />
            </TouchableOpacity>
          </View>

          <Text style={styles.sectionLabel}>Configuración</Text>
          <View style={styles.card}>
            <TouchableOpacity
              style={[styles.row, styles.rowLast]}
              activeOpacity={0.7}
              onPress={() => setInnerView("settings")}
            >
              <View style={styles.rowLeft}>
                <Ionicons name="cog-outline" size={22} color={colors.text} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>Ajustes</Text>
                  <Text style={styles.rowSub}>
                    Notificaciones, push, tema y cuenta
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.muted} />
            </TouchableOpacity>
          </View>

          <Text style={styles.footNote}>
            {isGuest
              ? "Al cerrar la app volverás a la pantalla de acceso. No se guardan acciones de invitado en el servidor."
              : "Los datos de Google son de demostración hasta conectar inicio de sesión real. El nombre y el correo se guardan en este dispositivo."}
          </Text>
        </ScrollView>
      ) : innerView === "settings" ? (
        renderSettings()
      ) : innerView === "editName" ? (
        renderEditName()
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.privacyBanner}>
            <Ionicons name="lock-closed-outline" size={20} color={colors.muted} />
            <Text style={styles.privacyBannerText}>
              {innerView === "favorites"
                ? "Esta lista es personal: otras personas no ven qué guardaste en favoritos."
                : "Tus reseñas publicadas son visibles donde corresponda, pero este historial de lo que escribiste solo lo ves tú aquí."}
            </Text>
          </View>
          {innerView === "favorites"
            ? renderFavoritesList()
            : renderReviewsList()}
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
}
