"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  DEFAULT_LANGUAGE,
  DIRECTION,
  LANGUAGE_STORAGE_KEY,
  MESSAGES,
  isLanguage,
  type Direction,
  type Language,
  type MessageKey,
} from "./config";

interface I18nContextValue {
  language: Language;
  dir: Direction;
  setLanguage: (language: Language) => void;
  t: (key: MessageKey) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function resolve(language: Language, key: MessageKey): string {
  let node: unknown = MESSAGES[language];
  for (const part of key.split(".")) {
    if (typeof node !== "object" || node === null) return key;
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === "string" ? node : key;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(DEFAULT_LANGUAGE);
  const dir = DIRECTION[language];

  // The first render matches the server (default language); the saved choice is read after mount.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (isLanguage(saved)) setLanguageState(saved);
    } catch {
      // Storage can be blocked: the app simply starts in the default language.
    }
  }, []);

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
    } catch {
      // The choice still applies for this session.
    }
  }, []);

  // Keep <html lang dir> in sync so the logical Tailwind utilities flip with the language.
  // The first run is skipped: before the saved choice is read, `language` is only the default,
  // and writing it would undo what the script in <head> already set.
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    document.documentElement.lang = language;
    document.documentElement.dir = dir;
  }, [language, dir]);

  const t = useCallback((key: MessageKey) => resolve(language, key), [language]);

  const value = useMemo(
    () => ({ language, dir, setLanguage, t }),
    [language, dir, setLanguage, t],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext);
  if (!context) throw new Error("useI18n must be used inside <I18nProvider>");
  return context;
}
