import { de } from "./de";
import { en, type Messages } from "./en";
import { es } from "./es";
import { fr } from "./fr";

export const locales = ["en", "fr", "es", "de"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

/** Each language's name in that language, for the language picker. */
export const localeNames: Record<Locale, string> = {
  en: "English",
  fr: "Français",
  es: "Español",
  de: "Deutsch",
};

const catalogs: Record<Locale, Messages> = { en, fr, es, de };

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}

/** Returns the messages of a locale. To add a language, create a `Messages` file and list it here. */
export function getMessages(locale: Locale = defaultLocale): Messages {
  return catalogs[locale];
}

/**
 * Picks the best supported locale from an Accept-Language header
 * ("fr-CH, fr;q=0.9, en;q=0.8"), by quality then order; English otherwise.
 */
export function negotiateLocale(header: string | null | undefined): Locale {
  if (!header) return defaultLocale;
  const ranked = header
    .split(",")
    .map((part, index) => {
      const [tag = "", ...params] = part.trim().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      const quality = q ? Number(q.slice(2)) : 1;
      return { language: tag.trim().toLowerCase().split("-")[0], quality, index };
    })
    .filter((entry) => Number.isFinite(entry.quality) && entry.quality > 0)
    .sort((a, b) => b.quality - a.quality || a.index - b.index);
  return ranked.map((entry) => entry.language).find(isLocale) ?? defaultLocale;
}

/** Replaces `{name}` placeholders in a message. */
export function format(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}

/** A YYYY-MM-DD day written out in the locale ("21 December 2026", "21 décembre 2026"). */
export function formatDay(day: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(`${day}T00:00:00Z`),
  );
}

export interface GameText {
  tagline: string;
  howTo: string;
  /** Label of the action button, for games with a controls bar. */
  action?: string;
  /** Short strings the game draws on its canvas, by name. */
  labels?: Readonly<Record<string, string>>;
}

/** A game's translated tagline and how-to (empty if the catalog has none). */
export function gameText(messages: Messages, slug: string): GameText {
  return (
    (messages.games as Readonly<Record<string, GameText | undefined>>)[slug] ?? { tagline: "", howTo: "" }
  );
}

export type { Messages };
