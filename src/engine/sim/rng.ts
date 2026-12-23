/**
 * Seeded pseudo-random generator (mulberry32).
 *
 * Only 32-bit integer operations are used, so every JavaScript engine
 * produces the same sequence for the same seed. The state is a plain number
 * stored inside the game state, which keeps states easy to copy and compare.
 */

/** Normalises any number to a non-zero unsigned 32-bit seed. */
export function normalizeSeed(seed: number): number {
  const s = seed >>> 0;
  return s === 0 ? 0x9e3779b9 : s;
}

/** Returns the next state and an unsigned 32-bit value. */
export function nextU32(state: number): [nextState: number, value: number] {
  const next = (state + 0x6d2b79f5) >>> 0;
  let t = next;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [next, (t ^ (t >>> 14)) >>> 0];
}

/** Mutable wrapper for game states that keep their generator in a field. */
export interface RngHolder {
  rng: number;
}

/** Unsigned 32-bit value; advances `holder.rng`. */
export function randomU32(holder: RngHolder): number {
  const [next, value] = nextU32(holder.rng);
  holder.rng = next;
  return value;
}

/** Integer in [min, max], both inclusive; advances `holder.rng`. */
export function randomInt(holder: RngHolder, min: number, max: number): number {
  if (!Number.isInteger(min) || !Number.isInteger(max) || max < min) {
    throw new RangeError(`randomInt: invalid range [${min}, ${max}]`);
  }
  const range = max - min + 1;
  if (range > 0x100000000) throw new RangeError("randomInt: range too large");
  return min + (randomU32(holder) % range);
}

/** True with probability `numerator / denominator`; advances `holder.rng`. */
export function randomChance(holder: RngHolder, numerator: number, denominator: number): boolean {
  return randomInt(holder, 0, denominator - 1) < numerator;
}
