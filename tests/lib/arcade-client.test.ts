import { describe, expect, it } from "vitest";
import { mergeStats } from "@/lib/arcade-client";

describe("mergeStats", () => {
  it("keeps the newer, larger stats when an older answer arrives late", () => {
    const fromGame2 = { best: 40, gamesPlayed: 12 };
    const lateFromGame1 = { best: 30, gamesPlayed: 11 };
    expect(mergeStats(fromGame2, lateFromGame1)).toEqual({ best: 40, gamesPlayed: 12 });
  });

  it("takes each value from whichever answer has the larger one", () => {
    expect(mergeStats({ best: 50, gamesPlayed: 3 }, { best: 20, gamesPlayed: 4 })).toEqual({
      best: 50,
      gamesPlayed: 4,
    });
  });
});
