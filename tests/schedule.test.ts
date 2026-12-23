import { describe, expect, it } from "vitest";
import { games as registry } from "@/games/registry";
import { featuredGame, releasedGames } from "@/games/schedule";
import type { GameMeta } from "@/games/types";
import { format } from "@/i18n";

const game = (slug: string, releaseDate: string): GameMeta => ({
  slug,
  title: slug,
  tagline: "",
  howTo: "",
  releaseDate,
  accent: "#fff",
});

const games = [game("a", "2027-01-04"), game("b", "2027-01-11"), game("c", "2027-01-18")];

describe("schedule", () => {
  it("features the latest released game", () => {
    expect(featuredGame(games, new Date("2027-01-12T10:00:00Z"))?.slug).toBe("b");
    expect(featuredGame(games, new Date("2027-01-18T00:00:00Z"))?.slug).toBe("c");
  });

  it("features nothing before the first release", () => {
    expect(featuredGame(games, new Date("2027-01-03T23:59:59Z"))).toBeUndefined();
  });

  it("honours a known override and ignores an unknown one", () => {
    const now = new Date("2027-01-12T00:00:00Z");
    expect(featuredGame(games, now, "a")?.slug).toBe("a");
    expect(featuredGame(games, now, "nope")?.slug).toBe("b");
  });

  it("lists released games newest first", () => {
    expect(releasedGames(games, new Date("2027-01-12T00:00:00Z")).map((g) => g.slug)).toEqual(["b", "a"]);
  });
});

describe("registry", () => {
  it("releases games on Mondays", () => {
    for (const meta of registry)
      expect(new Date(`${meta.releaseDate}T00:00:00Z`).getUTCDay(), meta.slug).toBe(1);
  });

  it("features Flip from Monday 2026-12-21", () => {
    expect(featuredGame(registry, new Date("2026-12-20T23:59:59Z"))).toBeUndefined();
    expect(featuredGame(registry, new Date("2026-12-21T00:00:00Z"))?.slug).toBe("flip");
  });
});

describe("i18n format", () => {
  it("fills placeholders and keeps unknown ones", () => {
    expect(format("Released {date} {x}", { date: "today" })).toBe("Released today {x}");
  });
});
