import { describe, expect, it } from "vitest";
import { cursorBurst, cursorFollow, cursorTarget, CURSOR_BURST_MS } from "@/lib/codrops-cursor";

describe("Codrops Liquid Glass cursor", () => {
  it("expands and fades over the original three-second duration", () => {
    expect(cursorBurst(0)).toEqual({ radius: 20, opacity: 1, frequency: 0.13, active: true });
    const mid = cursorBurst(1500);
    expect(mid.radius).toBeGreaterThan(20);
    expect(mid.radius).toBeLessThan(60);
    expect(mid.opacity).toBeGreaterThan(0);
    expect(mid.opacity).toBeLessThan(1);
    expect(mid.frequency).toBeGreaterThan(0.13);
    expect(cursorBurst(CURSOR_BURST_MS)).toEqual({ radius: 60, opacity: 0, frequency: 0.15, active: false });
    expect(cursorBurst(-1)).toEqual(cursorBurst(0));
    expect(cursorBurst(4000)).toEqual(cursorBurst(3000));
  });

  it("follows at equivalent speed on different refresh rates", () => {
    const a = cursorFollow(0, 100, 1000 / 60);
    const b = cursorFollow(cursorFollow(0, 100, 1000 / 120), 100, 1000 / 120);
    expect(a).toBeCloseTo(15);
    expect(b).toBeCloseTo(a);
    expect(cursorFollow(50, 100, 0)).toBe(50);
  });

  it("recognizes nested controls while ignoring disabled and editable targets", () => {
    const container = document.createElement("div");
    container.innerHTML = '<a href="#home"><span>Home</span></a><button disabled>Off</button><div role="button" aria-disabled="true">Off</div><input><div contenteditable="true"><span>Text</span></div><button data-no-liquid-cursor>Skip</button>';
    expect(cursorTarget(container.querySelector("a span")!)).toBe(container.querySelector("a"));
    for (const selector of ["button:disabled", "[aria-disabled]", "input", "[contenteditable] span", "[data-no-liquid-cursor]"]) {
      expect(cursorTarget(container.querySelector(selector)!)).toBeNull();
    }
  });
});
