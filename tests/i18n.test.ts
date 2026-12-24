import { describe, expect, it } from "vitest";
import { games } from "@/games/registry";
import { format, formatDay, gameText, getMessages, locales, negotiateLocale } from "@/i18n";

/** Every leaf of a catalog as "path" → value, arrays included. */
function leaves(value: unknown, path = ""): Map<string, string> {
  const out = new Map<string, string>();
  if (typeof value === "string") out.set(path, value);
  else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) {
      for (const [p, v] of leaves(item, path ? `${path}.${key}` : key)) out.set(p, v);
    }
  }
  return out;
}

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe("catalogs", () => {
  const reference = leaves(getMessages("en"));

  it.each(locales)("%s has exactly the English keys, with the same placeholders", (locale) => {
    const catalog = leaves(getMessages(locale));
    expect([...catalog.keys()].sort()).toEqual([...reference.keys()].sort());
    for (const [path, text] of catalog) {
      expect(text.trim(), `${locale}: ${path}`).not.toBe("");
      expect(placeholders(text), `${locale}: ${path}`).toEqual(placeholders(reference.get(path)!));
    }
  });

  it.each(locales)("%s describes every registered game", (locale) => {
    for (const game of games) {
      const text = gameText(getMessages(locale), game.slug);
      expect(text.tagline, `${locale}: ${game.slug}`).not.toBe("");
      expect(text.howTo, `${locale}: ${game.slug}`).not.toBe("");
    }
  });

  it("returns empty texts for an unknown game", () => {
    expect(gameText(getMessages("en"), "nope")).toEqual({ tagline: "", howTo: "" });
  });
});

describe("negotiateLocale", () => {
  it.each([
    [null, "en"],
    ["", "en"],
    ["fr-FR,fr;q=0.9,en-US;q=0.8,en;q=0.7", "fr"],
    ["de-CH", "de"],
    ["es-419,es;q=0.9", "es"],
    ["ja,de;q=0.5,fr;q=0.8", "fr"],
    ["en;q=0.5, es", "es"],
    ["it, pt", "en"],
    ["fr;q=0, de;q=0.1", "de"],
    ["*", "en"],
  ])("%s → %s", (header, expected) => {
    expect(negotiateLocale(header)).toBe(expected);
  });
});

describe("formatting", () => {
  it("writes days out in the locale", () => {
    expect(formatDay("2026-12-21", "en")).toBe("December 21, 2026");
    expect(formatDay("2026-12-21", "fr")).toBe("21 décembre 2026");
    expect(formatDay("2027-01-04", "de")).toBe("4. Januar 2027");
    expect(formatDay("2027-01-04", "es")).toBe("4 de enero de 2027");
  });

  it("fills placeholders", () => {
    expect(format("{best} · {played}", { best: 3, played: 9 })).toBe("3 · 9");
    expect(format("{missing}", {})).toBe("{missing}");
  });
});
