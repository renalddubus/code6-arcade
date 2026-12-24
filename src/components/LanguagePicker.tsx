"use client";

import { isLocale, localeNames, locales } from "@/i18n";
import { useI18n } from "@/i18n/client";
import styles from "@/app/page.module.css";

/** Chooses the UI language; the choice is stored on this device only. */
export function LanguagePicker() {
  const { locale, t, setLocale } = useI18n();
  return (
    <select
      className={styles.language}
      value={locale}
      aria-label={t.site.language}
      title={t.site.language}
      data-testid="language"
      onChange={(event) => {
        if (isLocale(event.target.value)) setLocale(event.target.value);
      }}
    >
      {locales.map((code) => (
        <option key={code} value={code} lang={code}>
          {localeNames[code]}
        </option>
      ))}
    </select>
  );
}
