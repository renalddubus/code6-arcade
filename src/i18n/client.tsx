"use client";

import { createContext, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { readStorage, writeStorage } from "@/engine/runtime/storage";
import { getMessages, isLocale, type Locale, type Messages } from "./index";

/** localStorage key of the language chosen in the picker. Never sent to the server. */
export const LOCALE_KEY = "code6:locale";

/** The language chosen on this device, kept in memory too in case storage is unavailable. */
let chosen: Locale | null = null;
const listeners = new Set<() => void>();

function storedLocale(): Locale | null {
  if (chosen) return chosen;
  const stored = readStorage(LOCALE_KEY);
  return isLocale(stored) ? stored : null;
}

function subscribe(listener: () => void): () => void {
  // Another tab changed the language: storage now holds the latest choice.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== LOCALE_KEY) return;
    chosen = null;
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function chooseLocale(locale: Locale): void {
  chosen = locale;
  writeStorage(LOCALE_KEY, locale);
  for (const listener of listeners) listener();
}

interface I18n {
  locale: Locale;
  t: Messages;
  setLocale: (locale: Locale) => void;
}

const I18nContext = createContext<I18n | null>(null);

/**
 * Provides the UI language. The server renders in the browser's language
 * (Accept-Language); a language chosen on this device replaces it after hydration.
 */
export function I18nProvider({ initial, children }: { initial: Locale; children: ReactNode }) {
  const stored = useSyncExternalStore(subscribe, storedLocale, () => null);
  const locale = stored ?? initial;

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const value = useMemo(() => ({ locale, t: getMessages(locale), setLocale: chooseLocale }), [locale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  const context = useContext(I18nContext);
  if (!context) throw new Error("useI18n must be used inside <I18nProvider>");
  return context;
}
