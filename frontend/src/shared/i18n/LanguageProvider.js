import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { translate } from "./messages";

export const LANGUAGE_STORAGE_KEY = "sleepalert.language";
export const LANGUAGE_OPTIONS = [
  { value: "vi", label: "Tiếng Việt" },
  { value: "en", label: "English" },
];
const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState("vi");
  const [ready, setReady] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const writes = useRef(Promise.resolve());
  const selection = useRef(0);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(LANGUAGE_STORAGE_KEY)
      .then((saved) => {
        if (active && (saved === "vi" || saved === "en")) setLanguage(saved);
      })
      .catch(() => {})
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (Platform.OS === "web" && typeof document !== "undefined") {
      document.documentElement.lang = language;
    }
  }, [language]);

  const changeLanguage = useCallback((next) => {
    if (!LANGUAGE_OPTIONS.some((option) => option.value === next)) return;
    const request = ++selection.current;
    setLanguage(next);
    setSaveError(false);
    // Serialize storage writes so rapid switches persist the last selection.
    writes.current = writes.current.catch(() => {}).then(() => AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, next))
      .catch(() => { if (selection.current === request) setSaveError(true); });
  }, []);
  const t = useCallback((value) => translate(value, language), [language]);
  const value = useMemo(() => ({
    language,
    locale: language === "vi" ? "vi-VN" : "en-US",
    changeLanguage,
    saveError,
    t,
  }), [language, changeLanguage, saveError, t]);

  if (!ready) return null;
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used inside LanguageProvider");
  return context;
}
