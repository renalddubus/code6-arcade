"use client";

import { localeNames, locales } from "@/i18n";
import { useI18n } from "@/i18n/client";
import styles from "@/app/page.module.css";

/** Chooses the UI language; the choice is stored on this device only. */
export function LanguagePicker() {
  const { locale, t, setLocale } = useI18n();
  return (
    <div role="group" aria-label={t.site.language} className={styles.picker} data-testid="language">
      {locales.map((code) => (
        <button
          key={code}
          type="button"
          lang={code}
          title={localeNames[code]}
          aria-label={`${localeNames[code]} (${code.toUpperCase()})`}
          aria-pressed={code === locale}
          onClick={() => setLocale(code)}
        >
          {code}
        </button>
      ))}
    </div>
  );
}
