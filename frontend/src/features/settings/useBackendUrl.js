import { useEffect, useState } from "react";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";

const STORAGE_KEY = "sleepalert.backendUrl";

function getSuggestedUrl() {
  const configured = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (configured) return configured;
  if (Platform.OS === "web") return "http://127.0.0.1:8000";

  // Expo Go usually serves JavaScript from the same computer as the backend.
  const expoHost = Constants.expoConfig?.hostUri || "";
  const host = expoHost.replace(/^\w+:\/\//, "").split(":")[0];
  const localIp =
    /^10\.\d+\.\d+\.\d+$/.test(host) ||
    /^192\.168\.\d+\.\d+$/.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\.\d+\.\d+$/.test(host);
  return localIp ? `http://${host}:8000` : "";
}

export function useBackendUrl() {
  const suggestedUrl = getSuggestedUrl();
  const [apiUrl, setApiUrl] = useState(suggestedUrl);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        if (active && saved) setApiUrl(saved);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  function changeApiUrl(value) {
    setApiUrl(value);
    AsyncStorage.setItem(STORAGE_KEY, value).catch(() => {});
  }

  return { apiUrl, changeApiUrl, suggestedUrl };
}
