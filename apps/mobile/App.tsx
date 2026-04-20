import { useCallback, useEffect, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import {
  ActivityIndicator,
  Animated,
  Modal,
  Platform,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { BuildingDetailScreen } from "./BuildingDetailScreen";
import { OrganizationProfileScreen } from "./OrganizationProfileScreen";
import { HomeScreen } from "./HomeScreen";
import { ProfileScreen } from "./ProfileScreen";
import { SearchScreen, type SearchNavigationSeed } from "./SearchScreen";
import { WelcomeScreen } from "./WelcomeScreen";
import { NotificationsScreen } from "./NotificationsScreen";
import type { InAppNotification } from "./notificationsStorage";
import { getUnreadNotificationCount } from "./notificationsStorage";
import { supabase } from "./lib/supabase";
import { setGuestSession, syncProfileFromSupabaseUser } from "./userProfileStorage";
import type { ProfileRef } from "./profileTypes";
import { ThemeProvider, useTheme } from "./ThemeContext";

type MainScreen = "home" | "search" | "profile";

type AuthPhase = "loading" | "welcome" | "app";

function AppShell() {
  const { width } = useWindowDimensions();
  const { colors } = useTheme();
  const [authPhase, setAuthPhase] = useState<AuthPhase>("loading");
  const [isGuestUser, setIsGuestUser] = useState(false);
  const isGuestRef = useRef(false);
  const [screen, setScreen] = useState<MainScreen>("home");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [openProfile, setOpenProfile] = useState<ProfileRef | null>(null);
  const [notificationUnreadCount, setNotificationUnreadCount] = useState(0);
  const [searchNavigationSeed, setSearchNavigationSeed] =
    useState<SearchNavigationSeed | null>(null);
  const slide = useRef(new Animated.Value(0)).current;

  const hasSupabase = supabase !== null;

  useEffect(() => {
    let unsub: (() => void) | undefined;

    const init = async () => {
      await setGuestSession(false);

      if (!supabase) {
        setAuthPhase("welcome");
        return;
      }
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session?.user) {
        await syncProfileFromSupabaseUser(session.user);
        setAuthPhase("app");
      } else {
        setAuthPhase("welcome");
      }

      const applySession = async (session: Session | null) => {
        if (session?.user) {
          isGuestRef.current = false;
          setIsGuestUser(false);
          await syncProfileFromSupabaseUser(session.user);
          await setGuestSession(false);
          setAuthPhase("app");
        } else if (isGuestRef.current) {
          setAuthPhase("app");
        } else {
          setAuthPhase("welcome");
        }
      };

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        void applySession(session);
      });
      unsub = () => subscription.unsubscribe();
    };

    void init();

    return () => {
      unsub?.();
    };
  }, []);

  const enterGuest = useCallback(() => {
    isGuestRef.current = true;
    setIsGuestUser(true);
    setAuthPhase("app");
  }, []);

  const exitToWelcome = useCallback(async () => {
    isGuestRef.current = false;
    setIsGuestUser(false);
    await setGuestSession(false);
    try {
      await supabase?.auth.signOut();
    } catch {
      /* ignore */
    }
    setAuthPhase("welcome");
  }, []);

  const openInSearch = useCallback((query: string) => {
    const q = query.trim();
    if (!q) return;
    setSearchNavigationSeed({ nonce: Date.now(), query: q });
    setScreen("search");
  }, []);

  const clearSearchNavigationSeed = useCallback(() => {
    setSearchNavigationSeed(null);
  }, []);

  const refreshNotificationUnread = useCallback(async () => {
    const n = await getUnreadNotificationCount();
    setNotificationUnreadCount(n);
  }, []);

  useEffect(() => {
    if (authPhase === "app") void refreshNotificationUnread();
  }, [authPhase, refreshNotificationUnread]);

  const closeNotificationsModal = useCallback(() => {
    setNotificationsOpen(false);
  }, []);

  const clearNotificationUnreadBadge = useCallback(() => {
    setNotificationUnreadCount(0);
  }, []);

  const handleNotificationNavigate = useCallback(
    (n: InAppNotification) => {
      setNotificationsOpen(false);
      requestAnimationFrame(() => {
        if (n.target.type === "search") {
          const q = n.target.query.trim();
          if (q) openInSearch(q);
        } else {
          setScreen("profile");
        }
      });
    },
    [openInSearch],
  );

  useEffect(() => {
    if (authPhase !== "app" || width <= 0) return;
    const index =
      screen === "home" ? 0 : screen === "search" ? 1 : 2;
    Animated.spring(slide, {
      toValue: -width * index,
      useNativeDriver: true,
      friction: 9,
      tension: 68,
    }).start();
  }, [authPhase, screen, width, slide]);

  if (authPhase === "loading") {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.bg,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <ActivityIndicator size="large" color={colors.accent} />
        <StatusBar style={colors.statusBarStyle} />
      </View>
    );
  }

  if (authPhase === "welcome") {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <WelcomeScreen
          hasSupabase={hasSupabase}
          onEnteredGuest={enterGuest}
        />
        <StatusBar style={colors.statusBarStyle} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, overflow: "hidden" }}>
      <Animated.View
        style={{
          flexDirection: "row",
          width: width * 3,
          height: "100%",
          transform: [{ translateX: slide }],
        }}
      >
        <View style={{ width, flex: 1 }}>
          <HomeScreen
            isGuest={isGuestUser}
            notificationUnreadCount={notificationUnreadCount}
            onOpenSearch={() => setScreen("search")}
            onOpenProfile={() => setScreen("profile")}
            onOpenNotifications={() => setNotificationsOpen(true)}
            onOpenCatalogProfile={(ref) => setOpenProfile(ref)}
          />
        </View>
        <View style={{ width, flex: 1 }}>
          <SearchScreen
            isGuest={isGuestUser}
            isActive={screen === "search"}
            onClose={() => setScreen("home")}
            navigationSeed={searchNavigationSeed}
            onNavigationSeedConsumed={clearSearchNavigationSeed}
            onOpenProfile={(ref) => setOpenProfile(ref)}
          />
        </View>
        <View style={{ width, flex: 1 }}>
          <ProfileScreen
            isGuest={isGuestUser}
            isActive={screen === "profile"}
            onClose={() => setScreen("home")}
            onOpenInSearch={openInSearch}
            onExitToWelcome={exitToWelcome}
          />
        </View>
      </Animated.View>
      <Modal
        visible={notificationsOpen}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setNotificationsOpen(false)}
      >
        <NotificationsScreen
          onClose={closeNotificationsModal}
          onUnreadCleared={clearNotificationUnreadBadge}
          onNavigate={handleNotificationNavigate}
        />
      </Modal>
      <Modal
        visible={openProfile !== null}
        animationType="slide"
        presentationStyle={
          Platform.OS === "ios" ? "pageSheet" : undefined
        }
        transparent={Platform.OS === "android"}
        statusBarTranslucent={Platform.OS === "android"}
        onRequestClose={() => setOpenProfile(null)}
      >
        {Platform.OS === "android" ? (
          <View
            style={{
              flex: 1,
              backgroundColor: "rgba(15, 15, 20, 0.45)",
              justifyContent: "flex-end",
            }}
          >
            <View
              style={{
                height: "91%",
                backgroundColor: colors.bg,
                borderTopLeftRadius: 22,
                borderTopRightRadius: 22,
                overflow: "hidden",
              }}
            >
              {openProfile?.kind === "building" ? (
                <BuildingDetailScreen
                  buildingId={openProfile.id}
                  onClose={() => setOpenProfile(null)}
                  isGuest={isGuestUser}
                />
              ) : openProfile?.kind === "agency" ||
                openProfile?.kind === "developer" ? (
                <OrganizationProfileScreen
                  kind={openProfile.kind}
                  id={openProfile.id}
                  onClose={() => setOpenProfile(null)}
                />
              ) : null}
            </View>
          </View>
        ) : openProfile?.kind === "building" ? (
          <BuildingDetailScreen
            buildingId={openProfile.id}
            onClose={() => setOpenProfile(null)}
            isGuest={isGuestUser}
          />
        ) : openProfile?.kind === "agency" ||
          openProfile?.kind === "developer" ? (
          <OrganizationProfileScreen
            kind={openProfile.kind}
            id={openProfile.id}
            onClose={() => setOpenProfile(null)}
          />
        ) : null}
      </Modal>
      <StatusBar style={colors.statusBarStyle} />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppShell />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
