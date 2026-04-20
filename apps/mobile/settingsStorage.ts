import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY_PUSH = "@alc/settings_push_notifications";

export async function loadPushNotificationsEnabled(): Promise<boolean> {
  try {
    const v = await AsyncStorage.getItem(KEY_PUSH);
    if (v === null) return true;
    return v === "1";
  } catch {
    return true;
  }
}

export async function savePushNotificationsEnabled(on: boolean): Promise<void> {
  await AsyncStorage.setItem(KEY_PUSH, on ? "1" : "0");
}
