import { describe, expect, it } from "vitest";
import { replay } from "@/engine/sim";
import { flipSim, Kind } from "@/games/flip/sim";
import { botPlay } from "../helpers/bot";
import { expectIntegerState, playScripted } from "../helpers/determinism";

describe("flip simulation", () => {
  it("ends quickly when nobody presses", () => {
    const result = replay(flipSim, 1, []);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.score).toBeLessThan(5);
      expect(result.ticks).toBeLessThan(1200);
    }
  });

  it("keeps every state value an integer", () => {
    playScripted(flipSim, 2024, (tick) => tick % 37 === 0);
  });

  it("gives the same score for the same seed and presses", () => {
    const played = playScripted(flipSim, 77, (tick) => tick % 53 === 20 || tick % 71 === 3);
    expect(played.state.dead).toBe(1);
    const first = replay(flipSim, 77, played.presses);
    expect(first).toEqual({ ok: true, score: played.score, ticks: played.ticks });
    for (let i = 0; i < 5; i++) expect(replay(flipSim, 77, played.presses)).toEqual(first);
  });

  it("matches a recorded reference game", () => {
    // Golden values: if they change, stored games no longer replay the same.
    // Bump flipSim.version and update them only on purpose.
    const played = playScripted(flipSim, 0xc0de6, (tick) => tick % 47 === 11 || tick % 89 === 0);
    const { rng, y, distance, speed, flips } = played.state;
    expect({ score: played.score, ticks: played.ticks, rng, y, distance, speed, flips })
      .toMatchInlineSnapshot(`
      {
        "distance": 270912,
        "flips": 14,
        "rng": 504743266,
        "score": 1,
        "speed": 672,
        "ticks": 416,
        "y": 42933,
      }
    `);
  });

  it("generates the same world for the same seed and a different one otherwise", () => {
    const world = (seed: number) => {
      const state = flipSim.init(seed);
      const seen: string[] = [];
      let last: unknown = null;
      for (let t = 0; t < 3000; t++) {
        flipSim.step(state, false, () => {});
        state.dead = 0; // keep scrolling to collect the generated obstacles
        const newest = state.obstacles.at(-1);
        if (newest && newest !== last) {
          seen.push(`${newest.kind}:${newest.top}:${newest.bottom}`);
          last = newest;
        }
      }
      return seen;
    };
    expect(world(5).length).toBeGreaterThan(10);
    expect(world(5)).toEqual(world(5));
    expect(world(5)).not.toEqual(world(6));
  });

  it("stays playable: a simple bot passes many obstacles", () => {
    for (const seed of [1, 42, 9001]) {
      const played = botPlay(flipSim, seed, 6000);
      expect(played.score, `seed ${seed}`).toBeGreaterThanOrEqual(25);
      expectIntegerState(played.state);
    }
  });

  it("introduces gates only after a few points", () => {
    const state = flipSim.init(3);
    let sawGateEarly = false;
    for (let t = 0; t < 4000 && state.score < 4; t++) {
      flipSim.step(state, false, () => {});
      state.dead = 0;
      if (state.obstacles.some((o) => o.kind === Kind.Gate)) sawGateEarly = true;
    }
    expect(sawGateEarly).toBe(false);
  });

  it("rejects presses after death", () => {
    const result = replay(flipSim, 1, [5000]);
    expect(result).toEqual({ ok: false, reason: "presses-after-end" });
  });
});
