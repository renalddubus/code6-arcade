import { describe, expect, it } from "vitest";
import { recordCrossings } from "@/engine/runtime/records";

/** Plays a list of scores through the helper, like the runner does tick after tick. */
function crossings(scores: number[], personal: number | null, world: number) {
  const fired: string[] = [];
  let personalTick: number | null = null;
  let worldTick: number | null = null;
  for (let i = 1; i < scores.length; i++) {
    const crossed = recordCrossings(scores[i - 1]!, scores[i]!, { personal, world });
    if (crossed.world && worldTick === null) {
      worldTick = i;
      fired.push(`${i}:world`);
    }
    if (crossed.personal && personalTick === null) {
      personalTick = i;
      fired.push(`${i}:personal`);
    }
  }
  return fired;
}

describe("recordCrossings", () => {
  it("never reports a new best when no best is stored", () => {
    expect(recordCrossings(0, 5, { personal: null, world: 0 })).toEqual({ personal: false, world: false });
    expect(recordCrossings(0, 5, { personal: 0, world: 0 })).toEqual({ personal: false, world: false });
  });

  it("fires once per game when a best is beaten", () => {
    expect(crossings([0, 1, 2, 3, 4, 5, 6], 3, 10)).toEqual(["4:personal"]);
  });

  it("reports a world record that also beats the personal best", () => {
    expect(recordCrossings(9, 11, { personal: 7, world: 10 })).toEqual({ personal: false, world: true });
    expect(crossings([0, 4, 8, 11], 7, 10)).toEqual(["2:personal", "3:world"]);
    expect(crossings([0, 12], 7, 10)).toEqual(["1:world", "1:personal"]);
  });

  it("does not count equal scores as records", () => {
    expect(crossings([0, 1, 2, 3, 3], 3, 3)).toEqual([]);
  });

  it("handles scores that jump by several points at once", () => {
    // A combo can add up to 4 points in one capture: 2 → 6 jumps over a best of 4.
    expect(crossings([0, 1, 2, 6, 10], 4, 8)).toEqual(["3:personal", "4:world"]);
  });
});
