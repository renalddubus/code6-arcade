import { describe, expect, it } from "vitest";
import { games as registry } from "@/games/registry";
import { closingDay, featuredGame, gameNumber, isCurrent, issueLabel, releasedGames } from "@/games/schedule";
import type { GameMeta } from "@/games/types";
import { format } from "@/i18n";

const game = (slug: string, releaseDate: string): GameMeta => ({
  slug,
  title: slug,
  releaseDate,
  accent: "#fff",
});

const games = [game("a", "2027-01-04"), game("b", "2027-01-11"), game("c", "2027-01-18")];

describe("schedule", () => {
  it("numbers games in release order, whatever the list order", () => {
    const shuffled = [games[2]!, games[0]!, games[1]!];
    expect(shuffled.map((g) => gameNumber(shuffled, g))).toEqual([3, 1, 2]);
    expect(issueLabel(shuffled, games[1]!)).toBe("02");
  });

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

  it("closes a game's leaderboard one week after release by default", () => {
    expect(closingDay(game("a", "2027-01-04"))).toBe("2027-01-11");
    expect(closingDay({ ...game("a", "2027-01-04"), closesOn: "2027-01-25" })).toBe("2027-01-25");
    expect(isCurrent(games[0]!, new Date("2027-01-10T23:59:59Z"))).toBe(true);
    expect(isCurrent(games[0]!, new Date("2027-01-11T00:00:00Z"))).toBe(false);
    expect(isCurrent(games[0]!, new Date("2027-01-03T23:59:59Z"))).toBe(false);
  });

  it("keeps a game current while it is named by the override", () => {
    expect(isCurrent(games[0]!, new Date("2027-03-01T00:00:00Z"), "a")).toBe(true);
    expect(isCurrent(games[0]!, new Date("2027-03-01T00:00:00Z"), "b")).toBe(false);
  });

  it("features nothing once every leaderboard is frozen", () => {
    expect(featuredGame(games, new Date("2027-01-25T00:00:00Z"))).toBeUndefined();
    expect(releasedGames(games, new Date("2027-01-25T00:00:00Z"))).toHaveLength(3);
  });

  it("features the newest current game when runs overlap", () => {
    const long = [{ ...game("a", "2027-01-04"), closesOn: "2027-02-01" }, game("b", "2027-01-11")];
    expect(featuredGame(long, new Date("2027-01-12T00:00:00Z"))?.slug).toBe("b");
    expect(featuredGame(long, new Date("2027-01-19T00:00:00Z"))?.slug).toBe("a");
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

  it("keeps Flip's leaderboard open until Monday 2027-01-04", () => {
    const flip = registry.find((meta) => meta.slug === "flip")!;
    expect(isCurrent(flip, new Date("2027-01-03T23:59:59Z"))).toBe(true);
    expect(isCurrent(flip, new Date("2027-01-04T00:00:00Z"))).toBe(false);
  });

  it("closes leaderboards on a Monday", () => {
    for (const meta of registry)
      expect(new Date(`${closingDay(meta)}T00:00:00Z`).getUTCDay(), meta.slug).toBe(1);
  });
});

describe("i18n format", () => {
  it("fills placeholders and keeps unknown ones", () => {
    expect(format("Released {date} {x}", { date: "today" })).toBe("Released today {x}");
  });
});
