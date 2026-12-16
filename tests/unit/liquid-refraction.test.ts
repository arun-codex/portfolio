import { describe, expect, it } from "vitest";
import { createLensMap } from "@/lib/liquid-refraction";

describe("Liquid Glass lens displacement", () => {
  const width = 80;
  const height = 48;
  const map = createLensMap(width, height, 20, 10);
  const pixel = (x: number, y: number) => Array.from(map.slice((y * width + x) * 4, (y * width + x) * 4 + 4));

  it("keeps the centre neutral and produces complete RGBA pixels", () => {
    expect(map).toHaveLength(width * height * 4);
    expect(pixel(40, 24)).toEqual([128, 128, 128, 255]);
  });

  it("displaces inward on the left and right rims", () => {
    expect(pixel(0, 24)[0]).toBeGreaterThan(128);
    expect(pixel(79, 24)[0]).toBeLessThan(128);
    expect(pixel(0, 24)[1]).toBe(128);
    expect(pixel(12, 24)[0]).toBe(128);
  });

  it("displaces inward on the upper and lower rims", () => {
    expect(pixel(40, 0)[1]).toBeGreaterThan(128);
    expect(pixel(40, 47)[1]).toBeLessThan(128);
    expect(pixel(40, 0)[0]).toBe(128);
  });
});
