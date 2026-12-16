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
  it("uses the requested muted orange, smoke gray and charcoal palette", () => {
    expect(palette.get("--bg-primary")).toBe("#eeeae5");
    expect(palette.get("--bg-surface")).toBe("rgba(248,245,241,.68)");
    expect(palette.get("--liquid-highlight")).toBe("#c86c3b");
    expect(palette.get("--text-primary")).toBe("#262323");
    expect(palette.get("--text-secondary")).toBe("#403b38");
    expect(palette.get("--radius-lg")).toBe("20px");
  });

  it("scopes every visual rule to the Liquid Glass theme", () => {
    stylesheet.walkRules((rule) => {
      for (const selector of rule.selectors) expect(selector.startsWith(".liquid-glass")).toBe(true);
    });
  });

  it("uses translucent content and clearer controls, with accessibility fallbacks", () => {
    expect(palette.get("--bg-glass")).toBe("rgba(255,255,255,.32)");
    expect(palette.get("--liquid-chrome")).toContain("0.28");
    expect(css).toContain("var(--liquid-refraction");
    expect(css).toContain("backdrop-filter: saturate(120%) blur(17px)");
    expect(css).toContain(".liquid-glass main .glass::before");
    expect(css).toContain("rgba(250,247,243,0.52)");
    expect(css).toContain("--liquid-lens-rim");
    expect(css).toContain("mask-composite: exclude");
    expect(css).toContain("prefers-reduced-transparency: reduce");
    expect(css).toContain("prefers-contrast: more");
    expect(css).toContain("@supports not");
  });

  it("uses live-text amber glass buttons with a specular edge and accessible fallback", () => {
    const ink = palette.get("--liquid-button-ink")!;
    expect(contrast(ink, palette.get("--liquid-button-base")!)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(ink, "#cdb7a3")).toBeGreaterThanOrEqual(4.5);
    expect(contrast(ink, "#ffffff")).toBeGreaterThanOrEqual(4.5);
    expect(css).toContain(".liquid-glass .liquid-button::after");
    expect(css).toContain("var(--liquid-button-edge)");
  });

  it("adds a vibrant interaction layer only on hover, focus and press", () => {
    const field = palette.get("--liquid-hover-field")!;
    expect(field).toContain("255,105,166");
    expect(field).toContain("71,169,255");
    expect(field).toContain("161,108,250");
    expect(css).toContain("@media (hover: hover) and (pointer: fine)");
    expect(css).toContain(".liquid-glass main .glass:hover::after");
    expect(css).toContain(":is(:focus-visible, :active)");
    expect(contrast(palette.get("--liquid-hover-ink")!, "#c4b6e7")).toBeGreaterThanOrEqual(4.5);
    expect(contrast(palette.get("--liquid-hover-accent")!, "#c4b6e7")).toBeGreaterThanOrEqual(4.5);
    expect(contrast(palette.get("--liquid-hover-ink")!, "#f3e6d9")).toBeGreaterThanOrEqual(4.5);
  });

  it("layers the original portrait in a responsive hero without changing other themes", () => {
    expect(css).toContain(".liquid-glass .portfolio-hero-layout");
    expect(css).toContain(".liquid-glass .portfolio-hero-portrait::before");
    expect(css).toContain(".liquid-glass .portfolio-hero-portrait::after");
    expect(css).toContain(".liquid-glass .liquid-hero-art");
    expect(css).toContain("grid-column: 1 / -1");
    expect(contrast("#262323", "#d6cbc1")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#403b38", "#e9ddd0")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#853710", "#e9ddd0")).toBeGreaterThanOrEqual(4.5);
    const hero = css.slice(css.indexOf("/* App-like landing:"), css.indexOf("/* Round, actually translucent social controls"));
    expect(hero).not.toContain("147,99,249");
    expect(hero).not.toContain("76,205,247");
    expect(hero).not.toContain("255,139,184");
  });

  it("uses accessible colors for text on the base surface and button labels", () => {
    const background = palette.get("--bg-primary")!;
    for (const token of ["--text-primary", "--text-secondary", "--text-muted", "--accent-primary", "--accent-secondary"]) {
      expect(contrast(palette.get(token)!, background), token).toBeGreaterThanOrEqual(4.5);
      expect(contrast(palette.get(token)!, "#e8d9ca"), token + " on tinted glass").toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(palette.get("--accent-primary")!, "#ffffff")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#853710", "#ffffff")).toBeGreaterThanOrEqual(4.5);
  });
});
