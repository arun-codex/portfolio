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
    expect(palette.get("--bg-surface")).toBe("rgba(248,245,241,.88)");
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

  it("separates standard content, regular glass and clear glass, with accessible fallbacks", () => {
    expect(palette.get("--bg-glass")).toBe("rgba(250,247,243,.84)");
    expect(palette.get("--liquid-chrome")).toContain("0.72");
    expect(palette.get("--liquid-chrome-clear")).toContain("0.28");
    const content = stylesheet.nodes.find((node) => node.type === "rule" && node.selector === ".liquid-glass .glass");
    expect(content?.toString()).toContain("backdrop-filter: none");
    expect(css).not.toContain(".liquid-glass main .glass::before");
    expect(css).not.toContain(".liquid-glass main .glass:hover::after");
    expect(css).toContain("var(--liquid-refraction");
    expect(css).toContain("[data-portfolio-navbar].glass::after");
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
    expect(css).toContain(".liquid-glass .liquid-button--primary::after");
    expect(css).toContain("var(--liquid-button-edge)");
  });

  it("uses restrained interaction feedback and reserves color reflections for prominent controls", () => {
    expect(palette.get("--liquid-hover-field")).toBe("rgba(249,237,223,.88)");
    expect(css).toContain("@media (hover: hover) and (pointer: fine)");
    expect(css).toContain(".liquid-glass .liquid-button--primary:not(:disabled):hover::before");
    expect(css).toContain(":is(:focus-visible, :active)");
    expect(css).toContain("[data-liquid-segmented] button[aria-pressed]:active");
    expect(contrast(palette.get("--liquid-hover-ink")!, "#f3e6d9")).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps the responsive hero content-first and free of extra glass slabs", () => {
    expect(css).toContain(".liquid-glass .portfolio-hero-layout");
    expect(css).toContain(".liquid-glass .portfolio-hero-portrait::before");
    expect(css).not.toContain(".liquid-glass .portfolio-hero-portrait::after");
    expect(css).not.toContain(".liquid-glass .liquid-hero-art");
    expect(css).toContain("grid-column: 1 / -1");
    expect(contrast("#262323", "#d6cbc1")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#403b38", "#e9ddd0")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#853710", "#e9ddd0")).toBeGreaterThanOrEqual(4.5);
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
