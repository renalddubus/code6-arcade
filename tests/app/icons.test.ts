import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Next.js serves these files by convention (/favicon.ico, /icon.svg, /apple-icon.png).
const appFile = (name: string) =>
  readFileSync(fileURLToPath(new URL(`../../src/app/${name}`, import.meta.url)));

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

describe("site icons", () => {
  it("has an SVG icon", () => {
    const svg = appFile("icon.svg").toString("utf8");
    expect(svg).toMatch(/^<svg[^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
    expect(svg).toMatch(/viewBox="0 0 32 32"/);
  });

  it("has a favicon.ico with a 32 × 32 image", () => {
    const ico = appFile("favicon.ico");
    expect(ico.readUInt16LE(0)).toBe(0); // reserved
    expect(ico.readUInt16LE(2)).toBe(1); // type: icon
    const count = ico.readUInt16LE(4);
    expect(count).toBeGreaterThan(0);
    // Directory entries are 16 bytes; a width or height of 0 means 256.
    const sizes = Array.from({ length: count }, (_, i) => {
      const entry = 6 + i * 16;
      return [ico[entry] || 256, ico[entry + 1] || 256];
    });
    expect(sizes).toContainEqual([32, 32]);
  });

  it("has an opaque 180 × 180 apple-icon.png", () => {
    const png = appFile("apple-icon.png");
    expect(png.subarray(0, 8).equals(PNG_SIGNATURE)).toBe(true);
    expect(png.toString("ascii", 12, 16)).toBe("IHDR");
    expect(png.readUInt32BE(16)).toBe(180); // width
    expect(png.readUInt32BE(20)).toBe(180); // height
    // Colour type 2 is RGB without alpha: iOS shows transparency as black.
    expect(png[25]).toBe(2);
    expect(png.includes(Buffer.from("tRNS"))).toBe(false);
  });
});
