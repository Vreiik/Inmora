import { Ionicons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  Share,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { getOAuthRedirectUri, signInWithGoogleNative } from "./lib/googleNativeAuth";
import type { ThemeColors } from "./theme";
import { useTheme } from "./ThemeContext";

type WelcomeScreenProps = {
  hasSupabase: boolean;
  onEnteredGuest: () => void;
};

function createWelcomeStyles(c: ThemeColors) {
  return StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: c.bg,
    },
    scrollContent: {
      flexGrow: 1,
      paddingHorizontal: 24,
      paddingBottom: 40,
      justifyContent: "center",
      maxWidth: 480,
      width: "100%",
      alignSelf: "center",
    },
    brand: {
      alignItems: "center",
      marginBottom: 28,
    },
    logoMark: {
      width: 56,
      height: 56,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface2,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 14,
    },
    title: {
      fontSize: 34,
      fontWeight: "700",
      color: c.text,
      letterSpacing: -1,
    },
    tagline: {
      marginTop: 12,
      fontSize: 15,
      lineHeight: 22,
      color: c.muted,
      textAlign: "center",
    },
    googleBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 10,
      backgroundColor: c.surface2,
      borderWidth: 1,
      borderColor: c.border,
      paddingVertical: 16,
      borderRadius: 16,
      marginTop: 8,
    },
    googleBtnText: {
      fontSize: 16,
      fontWeight: "700",
      color: c.text,
    },
    guestBtn: {
      marginTop: 14,
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 16,
      paddingHorizontal: 20,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
    },
    guestBtnTitle: {
      fontSize: 16,
      fontWeight: "700",
      color: c.text,
    },
    guestBtnSub: {
      marginTop: 4,
      fontSize: 13,
      lineHeight: 18,
      color: c.muted,
      textAlign: "center",
    },
    hint: {
      marginTop: 20,
      fontSize: 12,
      lineHeight: 18,
      color: c.hint,
      textAlign: "center",
    },
    oauthHelp: {
      marginTop: 12,
      alignItems: "center",
    },
    oauthHelpText: {
      fontSize: 13,
      lineHeight: 19,
      color: c.accent,
      textAlign: "center",
      textDecorationLine: "underline",
    },
  });
}

export function WelcomeScreen({
  hasSupabase,
  onEnteredGuest,
}: WelcomeScreenProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createWelcomeStyles(colors), [colors]);
  const [googleBusy, setGoogleBusy] = useState(false);

  const topInset =
    Platform.OS === "android"
      ? (RNStatusBar.currentHeight ?? 0) + 12
      : 56;

  const onGoogle = async () => {
    if (!hasSupabase) {
      Alert.alert(
        "Inicio con Google",
        "No se encontraron claves de Supabase. Opciones: (1) Asegúrate de tener apps/web/.env.local con NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY, o (2) crea apps/mobile/.env con EXPO_PUBLIC_SUPABASE_URL y EXPO_PUBLIC_SUPABASE_ANON_KEY. Luego reinicia Expo por completo.",
      );
      return;
    }
    setGoogleBusy(true);
    const { error } = await signInWithGoogleNative();
    setGoogleBusy(false);
    if (!error || error === "cancelled") return;
    Alert.alert("Inicio de sesión", error);
  };

  const showOAuthRedirectHelp = () => {
    const uri = getOAuthRedirectUri();
    Alert.alert(
      "URL de retorno (Redirect URL)",
      `Tu URL actual (cópiala tal cual en Supabase → Redirect URLs):\n${uri}\n\nEjemplos de URLs COMPLETAS (sustituye 192.168.1.10 por la IP de tu PC si es otra):\n\nexp://192.168.1.10:8081/--/auth/callback\nexp://192.168.1.10:8081/**\nalc://auth/callback\n\nSite URL recomendada (no solo el PC): una https completa, p. ej.\nhttps://tu-dominio.com\n\nEvita dejar solo http://localhost:3000 si pruebas en el celular: en el teléfono localhost no es tu PC.\n\nReinicia Expo tras editar .env.`,
      [
        {
          text: "Compartir texto",
          onPress: () => {
            void Share.share({ message: uri });
          },
        },
        { text: "Cerrar", style: "cancel" },
      ],
    );
  };

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingTop: topInset }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.brand}>
          <View style={styles.logoMark}>
            <Ionicons name="layers-outline" size={30} color={colors.text} />
          </View>
          <Text style={styles.title}>Inmora</Text>
          <Text style={styles.tagline}>
            Reseñas de edificios, administración y corredoras en la Región
            Metropolitana. Elige Google (misma cuenta que en la web) o entra como
            invitado para explorar.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.googleBtn}
          onPress={() => void onGoogle()}
          disabled={googleBusy}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Entrar con Google"
        >
          {googleBusy ? (
            <ActivityIndicator color={colors.accent} />
          ) : (
            <>
              <Ionicons name="logo-google" size={22} color={colors.text} />
              <Text style={styles.googleBtnText}>Entrar con Google</Text>
            </>
          )}
        </TouchableOpacity>

        {hasSupabase ? (
          <View style={styles.oauthHelp}>
            <TouchableOpacity
              onPress={showOAuthRedirectHelp}
              accessibilityRole="button"
              accessibilityLabel="Ver URL de retorno para Supabase"
            >
              <Text style={styles.oauthHelpText}>
                ¿Dónde está la URL para Supabase? Tócala para verla
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

        <TouchableOpacity
          style={styles.guestBtn}
          onPress={onEnteredGuest}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel="Continuar como invitado"
        >
          <Text style={styles.guestBtnTitle}>Continuar como invitado</Text>
          <Text style={styles.guestBtnSub}>
            Sin cuenta: solo mirar y buscar; al cerrar la app se vuelve a pedir
            acceso (no queda guardado).
          </Text>
        </TouchableOpacity>

        <Text style={styles.hint}>
          Con Google tu nombre y correo vienen de la cuenta, igual que en la web.
          Como invitado no hay sesión en el servidor ni acciones de cuenta.
        </Text>
      </ScrollView>
    </View>
  );
}
