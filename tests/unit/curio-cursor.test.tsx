import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CurioCursor } from "@/components/ui/CurioCursor";
import { curioEase, curioRing } from "@/lib/curio-cursor";

function mouseMove(target: Element, pointerType = "mouse") {
  const event = new MouseEvent("pointermove", { bubbles: true, clientX: 120, clientY: 140 });
  Object.defineProperty(event, "pointerType", { value: pointerType });
  fireEvent(target, event);
}

describe("Curio magnetic noisy cursor", () => {
  it("builds a closed eight-segment circle and animates its enlarged outline", () => {
    const rest = curioRing(15, 0, 0);
    expect(rest).toMatch(/^M 65.00 50.00/);
    expect(rest.match(/ C /g)).toHaveLength(8);
    expect(rest.endsWith(" Z")).toBe(true);
    expect(curioRing(15, 0, 400)).toBe(rest);
    expect(curioRing(37.5, 0, 0)).toMatch(/^M 87.50 50.00/);
    expect(curioRing(37.5, 4, 500)).not.toBe(curioRing(37.5, 4, 1500));
    expect(curioEase(0, 100, 1000 / 60)).toBeCloseTo(20);
    expect(curioEase(curioEase(0, 100, 1000 / 120), 100, 1000 / 120)).toBeCloseTo(20);
  });

  it("snaps the ring to hovered control center, enlarges, wobbles and then releases", () => {
    const media = vi.spyOn(window, "matchMedia").mockImplementation((query) => ({
      matches: query.includes("any-pointer"), media: query, onchange: null,
      addListener: vi.fn(), removeListener: vi.fn(), addEventListener: vi.fn(),
      removeEventListener: vi.fn(), dispatchEvent: vi.fn(),
    }));
    const frames = new Map<number, FrameRequestCallback>();
    let id = 0, now = 100;
    const request = vi.spyOn(window, "requestAnimationFrame").mockImplementation(cb => { frames.set(++id, cb); return id; });
    const cancel = vi.spyOn(window, "cancelAnimationFrame").mockImplementation(i => { frames.delete(i); });
    const tick = (n: number) => {
      for (let i = 0; i < n; i++) {
        now += 1000 / 60;
        const scheduled = [...frames.values()]; frames.clear();
        scheduled.forEach(cb => cb(now));
      }
    };
    const { container, getByRole, getByText, unmount } = render(<><CurioCursor enabled /><p>Text</p><button>Hover</button></>);
    try {
      const layer = container.querySelector<HTMLElement>(".curio-cursor")!;
      const svg = layer.querySelector("svg")!;
      const path = svg.querySelector("path")!;
      expect(layer).toHaveAttribute("aria-hidden", "true");
      const control = getByRole("button");
      vi.spyOn(control, "getBoundingClientRect").mockReturnValue({ left: 160, top: 180, width: 80, height: 40, right: 240, bottom: 220, x: 160, y: 180, toJSON: () => ({}) });
      mouseMove(getByText("Text"));
      tick(10);
      expect(svg.style.transform).toBe("translate3d(70px, 90px, 0)");
      expect(frames.size).toBe(0);
      mouseMove(control);
      tick(90);
      expect(svg.style.transform).toMatch(/translate3d\(149\.999/);
      const noisy = path.getAttribute("d");
      expect(noisy).not.toBe(curioRing(15, 0, 0));
      tick(30);
      expect(path.getAttribute("d")).not.toBe(noisy);
      mouseMove(getByText("Text"));
      tick(90);
      expect(path.getAttribute("d")).toBe(curioRing(15, 0, 0));
      expect(frames.size).toBe(0);
      fireEvent.keyDown(window, { key: "Tab" });
      expect(layer.style.opacity).toBe("0");
      mouseMove(control, "touch");
      expect(layer.style.opacity).toBe("0");
    } finally { unmount(); request.mockRestore(); cancel.mockRestore(); media.mockRestore(); }
  });

  it("does not activate in other themes or with reduced motion", () => {
    const media = vi.spyOn(window, "matchMedia").mockImplementation((query) => ({
      matches: query.includes("any-pointer") || query.includes("reduced-motion"), media: query, onchange: null,
      addListener: vi.fn(), removeListener: vi.fn(), addEventListener: vi.fn(),
      removeEventListener: vi.fn(), dispatchEvent: vi.fn(),
    }));
    const { container, rerender, unmount } = render(<CurioCursor enabled />);
    try {
      const layer = container.querySelector<HTMLElement>(".curio-cursor")!;
      mouseMove(layer);
      expect(layer.style.opacity).toBe("0");
      rerender(<CurioCursor enabled={false} />);
      expect(container.querySelector(".curio-cursor")).toBeNull();
    } finally { unmount(); media.mockRestore(); }
  });
});
