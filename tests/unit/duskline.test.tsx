import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRelay, kickRelay, RELAYS, relayPosition, relaySettled, selectRelay, stepRelay } from "@/lib/duskline-relay";
import { DusklineScene } from "@/components/ui/DusklineScene";

describe("Duskline relay model", () => {
  it("keeps a constant-length tether and damps the swing back to rest", () => {
    let state = kickRelay(createRelay(), 1);
    state = stepRelay(state, 1 / 60);
    expect(state.angle).toBeGreaterThan(0);
    const position = relayPosition(state);
    expect(Math.hypot(position.x - state.anchorX, position.y - state.anchorY)).toBeCloseTo(state.length);
    for (let i = 0; i < 1200; i++) state = stepRelay(state, 1 / 60);
    expect(relaySettled(state)).toBe(true);
  });

  it("smoothly moves between rooftops and clamps large frame delays", () => {
    const start = selectRelay(createRelay(), 2);
    const next = stepRelay(start, 3);
    expect(next).toEqual(stepRelay(start, 1 / 30));
    expect(next.anchorX).toBeGreaterThan(RELAYS[1].x);
    expect(next.anchorX).toBeLessThan(RELAYS[2].x);
    let state = next;
    for (let i = 0; i < 1200; i++) state = stepRelay(state, 1 / 60);
    expect(relaySettled(state)).toBe(true);
    expect(state.anchorX).toBeCloseTo(RELAYS[2].x);
    expect(selectRelay(state, 0, true)).toEqual(createRelay(0));
  });
});

describe("Duskline interactive scene", () => {
  it("offers working accessible rooftop controls, animation, reset and reduced motion", () => {
    const gradient = { addColorStop: vi.fn() };
    const noop = vi.fn();
    const context = new Proxy({}, { get: (_, key) => key === "createLinearGradient" || key === "createRadialGradient" ? () => gradient : noop });
    const canvas = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => context as CanvasRenderingContext2D);
    const listeners: Array<() => void> = [];
    const preference = {
      matches: false, media: "(prefers-reduced-motion: reduce)", onchange: null,
      addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
      addEventListener: vi.fn((_type: string, callback: () => void) => listeners.push(callback)),
      removeEventListener: vi.fn(),
    };
    const media = vi.spyOn(window, "matchMedia").mockReturnValue(preference);
    const frames = new Map<number, FrameRequestCallback>();
    let id = 0;
    const request = vi.spyOn(window, "requestAnimationFrame").mockImplementation(cb => { frames.set(++id, cb); return id; });
    const cancel = vi.spyOn(window, "cancelAnimationFrame").mockImplementation(i => { frames.delete(i); });
    const { unmount } = render(<DusklineScene />);
    try {
      expect(screen.getByRole("button", { name: "Central" })).toHaveAttribute("aria-pressed", "true");
      fireEvent.click(screen.getByRole("button", { name: "West" }));
      expect(screen.getByRole("button", { name: "West" })).toHaveAttribute("aria-pressed", "true");
      expect(frames.size).toBe(1);
      const callback = [...frames.values()][0]; frames.clear(); callback(120);
      expect(frames.size).toBe(1);
      fireEvent.click(screen.getByRole("button", { name: "Reset signal" }));
      expect(frames.size).toBe(0);
      expect(screen.getByRole("button", { name: "Central" })).toHaveAttribute("aria-pressed", "true");
      fireEvent.click(screen.getByRole("button", { name: "Swing right" }));
      expect(frames.size).toBe(1);
      preference.matches = true;
      act(() => listeners.forEach(cb => cb()));
      expect(frames.size).toBe(0);
      expect(screen.getByRole("button", { name: "Swing left" })).toBeDisabled();
      fireEvent.click(screen.getByRole("button", { name: "East" }));
      expect(screen.getByRole("button", { name: "East" })).toHaveAttribute("aria-pressed", "true");
      expect(frames.size).toBe(0);
    } finally { unmount(); canvas.mockRestore(); media.mockRestore(); request.mockRestore(); cancel.mockRestore(); }
  });
});
