/**
 * Fixed-point helpers for simulations.
 *
 * World coordinates are stored as integers in 1/256 pixel units ("sub-pixels").
 * Integer arithmetic below 2^53 is exact in every JavaScript engine, so a
 * simulation that only uses these helpers replays identically on the server.
 */

export const FP_SHIFT = 8;
export const FP_ONE = 1 << FP_SHIFT;

/** Converts whole pixels to fixed point. */
export function fx(pixels: number): number {
  return Math.trunc(pixels * FP_ONE);
}

/** Converts fixed point to (fractional) pixels, for rendering only. */
export function toPixels(value: number): number {
  return value / FP_ONE;
}

/** Fixed-point multiplication, rounded toward negative infinity. */
export function fmul(a: number, b: number): number {
  return Math.floor((a * b) / FP_ONE);
}

/** Fixed-point division, rounded toward negative infinity. */
export function fdiv(a: number, b: number): number {
  if (b === 0) throw new RangeError("fdiv: division by zero");
  return Math.floor((a * FP_ONE) / b);
}

/** Integer division rounded toward negative infinity. */
export function idiv(a: number, b: number): number {
  if (b === 0) throw new RangeError("idiv: division by zero");
  return Math.floor(a / b);
}

export function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

/** Axis-aligned rectangle overlap test on integer coordinates. */
export function overlaps(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number,
): boolean {
  return ax < bx + bw && bx < ax + aw && ay < by + bh && by < ay + ah;
}
