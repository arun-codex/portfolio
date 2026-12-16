import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import postcss from "postcss";

const css = readFileSync(resolve(process.cwd(), "src/app/liquid-glass.css"), "utf8");
const stylesheet = postcss.parse(css);
const palette = new Map<string, string>();
stylesheet.walkDecls((declaration) => {
  if (declaration.parent?.type === "rule" && declaration.parent.selector === ".liquid-glass") {
    palette.set(declaration.prop, declaration.value);
  }
});

function luminance(color: string) {
  const channels = color.slice(1).match(/.{2}/g)!.map((channel) => {
    const n = Number.parseInt(channel, 16) / 255;
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}
function contrast(a: string, b: string) {
  const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (values[0] + 0.05) / (values[1] + 0.05);
}
describe("Liquid Glass theme isolation and accessibility", () => {
  it("uses the requested pink, purple and dark plum palette", () => {
    expect(palette.get("--bg-primary")).toBe("#f8ecfb");
    expect(palette.get("--bg-surface")).toBe("#fff7ff");
    expect(palette.get("--liquid-highlight")).toBe("#9b40d4");
    expect(palette.get("--text-primary")).toBe("#241235");
    expect(palette.get("--text-secondary")).toBe("#43274e");
    expect(palette.get("--radius-lg")).toBe("20px");
  });

  it("scopes every visual rule to the Liquid Glass theme", () => {
    stylesheet.walkRules((rule) => {
      for (const selector of rule.selectors) expect(selector.startsWith(".liquid-glass")).toBe(true);
    });
  });

  it("uses translucent content and clearer controls, with accessibility fallbacks", () => {
    expect(palette.get("--bg-glass")).toBe("rgba(255,255,255,.48)");
    expect(palette.get("--liquid-chrome")).toContain("0.36");
    expect(css).toContain("var(--liquid-refraction");
    expect(css).toContain("backdrop-filter: saturate(145%) blur(14px)");
    expect(css).toContain(".liquid-glass main .glass");
    expect(css).toContain("--liquid-lens-rim");
    expect(css).toContain("mask-composite: exclude");
    expect(css).toContain("prefers-reduced-transparency: reduce");
    expect(css).toContain("prefers-contrast: more");
    expect(css).toContain("@supports not");
  });

  it("uses live-text orchid buttons with a specular edge and accessible fallback", () => {
    const ink = palette.get("--liquid-button-ink")!;
    expect(contrast(ink, palette.get("--liquid-button-base")!)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(ink, "#dca8ec")).toBeGreaterThanOrEqual(4.5);
    expect(contrast(ink, "#ffffff")).toBeGreaterThanOrEqual(4.5);
    expect(css).toContain(".liquid-glass .liquid-button::after");
    expect(css).toContain("var(--liquid-button-edge)");
  });

  it("uses accessible colors for text on the base surface and button labels", () => {
    const background = palette.get("--bg-primary")!;
    for (const token of ["--text-primary", "--text-secondary", "--text-muted", "--accent-primary", "--accent-secondary"]) {
      expect(contrast(palette.get(token)!, background), token).toBeGreaterThanOrEqual(4.5);
      expect(contrast(palette.get(token)!, "#edd5fa"), token + " on tinted glass").toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(palette.get("--accent-primary")!, "#ffffff")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#8b25b3", "#ffffff")).toBeGreaterThanOrEqual(4.5);
  });
});
