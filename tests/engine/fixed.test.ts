import { describe, expect, it } from "vitest";
import { clamp, fdiv, FP_ONE, fmul, fx, idiv, overlaps, toPixels } from "@/engine/sim";

describe("fixed point", () => {
  it("converts pixels", () => {
    expect(fx(1)).toBe(FP_ONE);
    expect(fx(1.5)).toBe(384);
    expect(toPixels(fx(3.25))).toBe(3.25);
  });

  it("multiplies and divides with floor rounding", () => {
    expect(fmul(fx(2), fx(3))).toBe(fx(6));
    expect(fmul(fx(0.5), fx(0.5))).toBe(fx(0.25));
    expect(fmul(-1, 1)).toBe(-1);
    expect(fdiv(fx(3), fx(2))).toBe(fx(1.5));
    expect(idiv(-7, 2)).toBe(-4);
    expect(() => fdiv(1, 0)).toThrow(RangeError);
  });

  it("clamps and detects overlaps", () => {
    expect(clamp(5, 0, 3)).toBe(3);
    expect(clamp(-1, 0, 3)).toBe(0);
    expect(overlaps(0, 0, 10, 10, 9, 9, 5, 5)).toBe(true);
    expect(overlaps(0, 0, 10, 10, 10, 0, 5, 5)).toBe(false);
  });
});
