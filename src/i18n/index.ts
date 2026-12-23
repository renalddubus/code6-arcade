import { en, type Messages } from "./en";

export const locales = ["en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

const catalogs: Record<Locale, Messages> = { en };

/**
 * Returns the messages of a locale. Only English exists for now: to add a
 * language, create a file with the `Messages` shape and list it here.
 */
export function getMessages(locale: Locale = defaultLocale): Messages {
  return catalogs[locale];
}

/** Replaces `{name}` placeholders in a message. */
export function format(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}

export type { Messages };
