import { useEffect, useState } from "react";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";

import { shouldMigrateBackendUrl } from "./backendUrlMigration";

const STORAGE_KEY = "sleepalert.backendUrl";

function isLanHost(host) {
  return (
    /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host) ||
    /^192\.168\.\d{1,3}\.\d{1,3}$/.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/.test(host)
  );
}

function getSuggestedUrl() {
  // Deployed web always uses the API behind its own reverse proxy.
  if (Platform.OS === "web" && !__DEV__) {
    return typeof window !== "undefined" ? `${window.location.origin}/api` : "";
  }

  const configured = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (configured) return configured;

  if (Platform.OS === "web") {
    const browserHost = typeof window !== "undefined" ? window.location.hostname : "";
    if (isLanHost(browserHost)) return `http://${browserHost}:8000`;
    return "http://127.0.0.1:8000";
  }

  // Expo Go usually serves JavaScript from the same computer as the backend.
  const expoHost = Constants.expoConfig?.hostUri || "";
  const host = expoHost.replace(/^\w+:\/\//, "").split(":")[0];
  const localIp =
    /^10\.\d+\.\d+\.\d+$/.test(host) ||
    /^192\.168\.\d+\.\d+$/.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\.\d+\.\d+$/.test(host);
  return localIp ? `http://${host}:8000` : "";
}

function isLoopbackUrl(value) {
  try {
    const hostname = new URL(value).hostname;
    return hostname === "localhost" || hostname === "127.0.0.1";
  } catch {
    return false;
  }
}

export function useBackendUrl() {
  const suggestedUrl = getSuggestedUrl();
  const [apiUrl, setApiUrl] = useState(suggestedUrl);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    // Never let an old LAN/HTTP URL override the deployed web origin.
    if (Platform.OS === "web" && !__DEV__) {
      setReady(true);
      return undefined;
    }
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        if (!active) return;
        if (shouldMigrateBackendUrl(saved, suggestedUrl, Platform.OS, __DEV__)) {
          setApiUrl(suggestedUrl);
          AsyncStorage.setItem(STORAGE_KEY, suggestedUrl).catch(() => {});
          return;
        }
        const hostedOnLan =
          Platform.OS === "web" &&
          typeof window !== "undefined" &&
          isLanHost(window.location.hostname);
        if (saved && !(hostedOnLan && isLoopbackUrl(saved))) {
          setApiUrl(saved);
        } else if (hostedOnLan && suggestedUrl) {
          setApiUrl(suggestedUrl);
          AsyncStorage.setItem(STORAGE_KEY, suggestedUrl).catch(() => {});
        }
      })
      .catch(() => {})
      .finally(() => setReady(true));
    return () => {
      active = false;
    };
  }, []);

  function changeApiUrl(value) {
    if (Platform.OS === "web" && !__DEV__) return;
    setApiUrl(value);
    AsyncStorage.setItem(STORAGE_KEY, value).catch(() => {});
  }

  return { apiUrl, changeApiUrl, suggestedUrl, ready };
}
