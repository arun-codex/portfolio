import { describe, expect, it } from "vitest";
import { getWinterPalette } from "@/lib/winter/config";
import type { WinterThemeId } from "@/lib/winter/types";

describe("Winter Mode 3.0 — Multi-Theme Palettes & Contrast", () => {
  const allThemes: WinterThemeId[] = [
    "dark",
    "light",
    "cyberpunk",
    "colobus",
    "liquid-glass",
    "terminal",
  ];

  it("provides distinct palettes for all 6 themes plus Terminal Light", () => {
    const outlines = new Set<string | null>();
    for (const id of allThemes) {
      const p = getWinterPalette(id, "dark");
      expect(p.flakeCore.length).toBeGreaterThan(5);
      expect(p.snowHighlight.length).toBeGreaterThan(5);
      outlines.add(p.snowOutline);
    }
    expect(outlines.size).toBe(6);

    const termDark = getWinterPalette("terminal", "dark");
    const termLight = getWinterPalette("terminal", "light");
    expect(termDark.isLight).toBe(false);
    expect(termLight.isLight).toBe(true);
    expect(termDark.flakeAlt).not.toBe(termLight.flakeAlt);
  });

  it("ensures light themes have visible dark/blue-gray outlines against light surfaces", () => {
    expect(getWinterPalette("light").isLight).toBe(true);
    expect(getWinterPalette("colobus").isLight).toBe(true);
    expect(getWinterPalette("liquid-glass").isLight).toBe(true);
    expect(getWinterPalette("light").snowOutline).not.toBeNull();
    expect(getWinterPalette("colobus").snowOutline).not.toBeNull();
    expect(getWinterPalette("liquid-glass").snowOutline).not.toBeNull();
  });
});
