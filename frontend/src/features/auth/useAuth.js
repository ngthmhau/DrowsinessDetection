import { useCallback, useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { authApi } from "./authApi";

const TOKEN_KEY = "sleepalert.authToken";

export function useAuth(apiUrl, backendReady) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const apiUrlRef = useRef(apiUrl);

  useEffect(() => {
    apiUrlRef.current = apiUrl;
  }, [apiUrl]);

  useEffect(() => {
    if (!backendReady) return undefined;
    let active = true;
    AsyncStorage.getItem(TOKEN_KEY)
      .then(async (savedToken) => {
        if (!savedToken || !apiUrlRef.current) return;
        try {
          const result = await authApi.me(apiUrlRef.current, savedToken);
          if (active) {
            setToken(savedToken);
            setUser(result);
          }
        } catch (error) {
          if (error.status === 401) await AsyncStorage.removeItem(TOKEN_KEY);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [backendReady]);

  const authenticate = useCallback(async (mode, payload, remember) => {
    const result = mode === "register"
      ? await authApi.register(apiUrl, payload)
      : await authApi.login(apiUrl, payload);
    setToken(result.access_token);
    setUser(result.user);
    if (remember) await AsyncStorage.setItem(TOKEN_KEY, result.access_token);
    else await AsyncStorage.removeItem(TOKEN_KEY);
    return result.user;
  }, [apiUrl]);

  const logout = useCallback(async () => {
    setUser(null);
    setToken(null);
    await AsyncStorage.removeItem(TOKEN_KEY);
  }, []);

  return { user, token, loading: loading || !backendReady, authenticate, logout };
}


