import { describe, expect, it } from "vitest";
import { isValidPressList, replay } from "@/engine/sim";
import { counterGame } from "../helpers/counter-game";
import { playScripted } from "../helpers/determinism";

describe("replay", () => {
  it("recomputes the score of a recorded game", () => {
    const played = playScripted(counterGame, 1234, (tick) => tick % 20 === 5);
    expect(played.score).toBeGreaterThan(0);
    const result = replay(counterGame, 1234, played.presses);
    expect(result).toEqual({ ok: true, score: played.score, ticks: played.ticks });
  });

  it("gives the same result every time", () => {
    const presses = [3, 10, 25, 40];
    const first = replay(counterGame, 5, presses);
    for (let i = 0; i < 10; i++) expect(replay(counterGame, 5, presses)).toEqual(first);
  });

  it("depends on the seed", () => {
    const played = playScripted(counterGame, 1, (tick) => tick % 20 === 5);
    const other = replay(counterGame, 2, played.presses);
    expect(other).not.toEqual({ ok: true, score: played.score, ticks: played.ticks });
  });

  it("rejects presses after the game ended", () => {
    const result = replay(counterGame, 1, [500]);
    expect(result).toEqual({ ok: false, reason: "presses-after-end" });
  });

  it("rejects malformed press lists", () => {
    for (const bad of [null, "1,2", [1, 1], [2, 1], [-1], [1.5], [counterGame.maxTicks], [Number.NaN], {}]) {
      expect(replay(counterGame, 1, bad)).toEqual({ ok: false, reason: "invalid-presses" });
    }
    expect(isValidPressList(new Array(counterGame.maxTicks + 1).fill(0), counterGame.maxTicks)).toBe(false);
    expect(isValidPressList([], counterGame.maxTicks)).toBe(true);
  });
});
