import { describe, expect, it } from "vitest";
import { nextU32, normalizeSeed, randomChance, randomInt, randomU32 } from "@/engine/sim";

describe("rng", () => {
  it("produces a fixed, engine-independent sequence", () => {
    // Reference mulberry32 values: changing them breaks the replay of every stored game.
    const holder = { rng: 42 };
    const values = Array.from({ length: 5 }, () => randomU32(holder));
    expect(values).toEqual([2581720956, 1925393290, 3661312704, 2876485805, 750819978]);
  });

  it("is deterministic for a given seed and differs between seeds", () => {
    const a = { rng: 7 };
    const b = { rng: 7 };
    const c = { rng: 8 };
    const seqA = Array.from({ length: 100 }, () => randomU32(a));
    const seqB = Array.from({ length: 100 }, () => randomU32(b));
    const seqC = Array.from({ length: 100 }, () => randomU32(c));
    expect(seqA).toEqual(seqB);
    expect(seqA).not.toEqual(seqC);
  });

  it("returns unsigned 32-bit integers", () => {
    let state = 1;
    for (let i = 0; i < 10_000; i++) {
      const [next, value] = nextU32(state);
      state = next;
      expect(Number.isInteger(value) && value >= 0 && value <= 0xffffffff).toBe(true);
    }
  });

  it("keeps randomInt within bounds and covers the range", () => {
    const holder = { rng: 123 };
    const seen = new Set<number>();
    for (let i = 0; i < 2000; i++) {
      const value = randomInt(holder, -3, 3);
      expect(value).toBeGreaterThanOrEqual(-3);
      expect(value).toBeLessThanOrEqual(3);
      seen.add(value);
    }
    expect(seen.size).toBe(7);
    expect(() => randomInt(holder, 5, 4)).toThrow(RangeError);
    expect(() => randomInt(holder, 0, 1.5)).toThrow(RangeError);
  });

  it("randomChance follows its probability roughly", () => {
    const holder = { rng: 99 };
    let hits = 0;
    for (let i = 0; i < 10_000; i++) if (randomChance(holder, 1, 4)) hits++;
    expect(hits).toBeGreaterThan(2300);
    expect(hits).toBeLessThan(2700);
  });

  it("never uses a zero seed", () => {
    expect(normalizeSeed(0)).not.toBe(0);
    expect(normalizeSeed(-1)).toBe(0xffffffff);
  });
});
