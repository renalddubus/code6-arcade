import { describe, expect, it } from "vitest";
import { replay } from "@/engine/sim";
import { barCount, flipSim, Kind, type FlipState } from "@/games/flip/sim";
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

  it("scores one point per bar: a block is worth 1, a gate 2", () => {
    const played = botPlay(flipSim, 42, 6000);
    // Replay the bot's presses, adding the bars of each obstacle as it is passed.
    const state: FlipState = flipSim.init(42);
    const presses = new Set(played.presses);
    let expected = 0;
    let gates = 0;
    for (let t = 0; !flipSim.isOver(state) && t < 6000; t++) {
      const before = state.obstacles.filter((o) => !o.passed);
      flipSim.step(state, presses.has(t), () => {});
      for (const obstacle of before) {
        if (obstacle.passed) {
          expected += barCount(obstacle);
          if (obstacle.kind === Kind.Gate) gates++;
        }
      }
    }
    expect(gates).toBeGreaterThan(0);
    expect(state.score).toBe(expected);
    expect(state.score).toBe(state.cleared + gates);
  });

  it("counts bars per obstacle kind", () => {
    expect(barCount({ x: 0, kind: Kind.Low, top: 0, bottom: 100, passed: 0 })).toBe(1);
    expect(barCount({ x: 0, kind: Kind.High, top: 100, bottom: 0, passed: 0 })).toBe(1);
    expect(barCount({ x: 0, kind: Kind.Gate, top: 100, bottom: 100, passed: 0 })).toBe(2);
  });

  it("matches a recorded reference game played by the bot", () => {
    // Golden values for a long game with gates: see the reference game above.
    const played = botPlay(flipSim, 0xf11b, 6000);
    const { rng, cleared, flips } = played.state;
    expect({ score: played.score, ticks: played.ticks, cleared, rng, flips }).toMatchInlineSnapshot(`
      {
        "cleared": 82,
        "flips": 58,
        "rng": 2305275612,
        "score": 128,
        "ticks": 6000,
      }
    `);
  });

  it("introduces gates only after a few obstacles", () => {
    const state = flipSim.init(3);
    let sawGateEarly = false;
    for (let t = 0; t < 4000 && state.cleared < 4; t++) {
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
