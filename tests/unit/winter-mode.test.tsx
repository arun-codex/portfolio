import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import React from "react";
import {
  WINTER_MODE_EVENT,
  WINTER_MODE_STORAGE_KEY,
  createRng,
  parseStoredWinterMode,
  readStoredWinterMode,
  writeStoredWinterMode,
  getWinterPalette,
} from "@/lib/winter/config";
import {
  createSurfaceState,
  depositSnow,
  collectSnow,
  sampleSnowDepth,
  totalSurfaceSnow,
  resizeSurfaceState,
  relaxSnow,
} from "@/lib/winter/accumulation";
import { isValidStackCandidate, findSupportBelow } from "@/lib/winter/collision";
import {
  createSnowball,
  growSnowballByMass,
  massFromRadius,
  radiusFromMass,
  computeReleaseVelocity,
  stepSnowball,
} from "@/lib/winter/snowballPhysics";
import { createSnowflakes, stepSnowfall } from "@/lib/winter/snowfall";
import {
  tryStackDroppedBall,
  detachSnowmanHead,
  destroySnowman,
  triggerSnowmanClickReaction,
  stepSnowman,
} from "@/lib/winter/snowman";
import { getAdaptiveParticleCount } from "@/lib/winter/performance";
import { WinterModeToggle } from "@/components/winter/WinterModeToggle";
import type { SnowSurfaceRect, SnowSurfaceState, Snowman } from "@/lib/winter/types";
import { BOTTOM_SURFACE_ID, WINTER_CONFIG } from "@/lib/winter/config";

describe("Winter Mode 2.0 — preferences & storage resilience", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("defaults to OFF for first-time visitors and honors explicit true/false preferences", () => {
    expect(parseStoredWinterMode(null)).toBe(false);
    expect(parseStoredWinterMode(undefined)).toBe(false);
    expect(parseStoredWinterMode("garbage")).toBe(false);
    expect(parseStoredWinterMode("true")).toBe(true);
    expect(parseStoredWinterMode("false")).toBe(false);

    expect(readStoredWinterMode()).toBe(false);
    expect(writeStoredWinterMode(true)).toBe(true);
    expect(readStoredWinterMode()).toBe(true);
    expect(writeStoredWinterMode(false)).toBe(true);
    expect(readStoredWinterMode()).toBe(false);
  });

  it("handles blocked localStorage cleanly without throwing", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("Denied", "SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Denied", "SecurityError");
    });
    expect(readStoredWinterMode()).toBe(false);
    expect(writeStoredWinterMode(true)).toBe(false);
  });

  it("renders minimal snowflake toggle with proper accessibility and cross-tab sync", async () => {
    render(<WinterModeToggle />);
    const btn = screen.getByRole("button", { name: "Winter mode" });
    expect(btn).toHaveAttribute("aria-pressed", "false");
    expect(btn.textContent).toBe(""); // Minimal icon only — zero permanent text

    fireEvent.click(btn);
    expect(btn).toHaveAttribute("aria-pressed", "true");
    expect(window.localStorage.getItem(WINTER_MODE_STORAGE_KEY)).toBe("true");

    // Cross-tab storage event sync
    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", { key: WINTER_MODE_STORAGE_KEY, newValue: "false" })
      );
    });
    expect(btn).toHaveAttribute("aria-pressed", "false");

    // Custom event sync
    act(() => {
      window.dispatchEvent(new CustomEvent(WINTER_MODE_EVENT, { detail: true }));
    });
    expect(btn).toHaveAttribute("aria-pressed", "true");
  });

  it("provides visible contrast outlines in light theme and respects adaptive particle density", () => {
    expect(getWinterPalette("light").snowOutline).not.toBeNull();
    expect(getWinterPalette("light").isLight).toBe(true);
    expect(getWinterPalette("dark").isLight).toBe(false);

    const desktopNormal = getAdaptiveParticleCount(1440, 900, false);
    const desktop3D = getAdaptiveParticleCount(1440, 900, true);
    const mobile = getAdaptiveParticleCount(390, 844, false);
    expect(desktopNormal).toBeGreaterThanOrEqual(45);
    expect(desktopNormal).toBeLessThanOrEqual(110);
    expect(desktop3D).toBeLessThan(desktopNormal);
    expect(mobile).toBeGreaterThanOrEqual(18);
    expect(mobile).toBeLessThanOrEqual(45);
  });
});

describe("Winter Mode 2.0 — snowfall & accumulation height map", () => {
  it("moves snowflakes downward and deposits snow onto eligible surface tops", () => {
    const rng = createRng(101);
    const state = createSurfaceState("card-1", 200, 24, false, 12, rng);
    const beforeTotal = totalSurfaceSnow(state);
    const states = new Map<string, SnowSurfaceState>([
      ["card-1", state],
      [BOTTOM_SURFACE_ID, createSurfaceState(BOTTOM_SURFACE_ID, 400, 48, true, 0, rng)],
    ]);
    const rects: SnowSurfaceRect[] = [
      { id: "card-1", left: 100, top: 100, right: 300, bottom: 260, width: 200, height: 160, borderRadius: 12, isBottomBank: false, visible: true },
    ];
    const flakes = createSnowflakes(1, 400, 400, rng);
    flakes[0].x = 200;
    flakes[0].y = 95;
    flakes[0].speedY = 120;
    flakes[0].layer = 1;
    flakes[0].radius = 2;

    stepSnowfall(flakes, 0.08, 1.0, 400, 400, rects, states, 0, 0, 0, 0, false, null, null, rng);
    expect(totalSurfaceSnow(state)).toBeGreaterThan(beforeTotal);
  });

  it("caps snow depth, removes mass during collection, relaxes peaks, and preserves snow across resize", () => {
    const rng = createRng(202);
    const state = createSurfaceState("card-2", 240, 22, false, 10, rng);

    for (let i = 0; i < 60; i++) depositSnow(state, 120, 4);
    expect(sampleSnowDepth(state, 120)).toBeLessThanOrEqual(22);

    const beforeCollect = totalSurfaceSnow(state);
    const collected = collectSnow(state, 120, 18, 0.85);
    expect(collected).toBeGreaterThan(0);
    expect(totalSurfaceSnow(state)).toBeLessThan(beforeCollect);

    // Clearing already-cleared spot collects significantly less
    const secondCollect = collectSnow(state, 120, 18, 0.85);
    expect(secondCollect).toBeLessThan(collected * 0.4);

    // Resize retains proportional snow
    resizeSurfaceState(state, 360, 22, 10);
    expect(state.width).toBe(360);
    expect(totalSurfaceSnow(state)).toBeGreaterThan(0);

    // Relaxation lowers sharp peaks smoothly
    state.heights[10] = 22;
    state.heights[11] = 2;
    relaxSnow(state, 0.05);
    expect(state.heights[10]).toBeLessThan(22);
  });
});

describe("Winter Mode 2.0 — snowball physics & release velocity", () => {
  it("converts collected mass consistently into radius and respects max size", () => {
    const ball = createSnowball("b1", 100, 100, 8, false, 1);
    const initialR = ball.radius;
    const initialM = ball.mass;
    expect(radiusFromMass(massFromRadius(16), false)).toBeCloseTo(16, 4);

    growSnowballByMass(ball, 180, false);
    expect(ball.mass).toBeGreaterThan(initialM);
    expect(ball.radius).toBeGreaterThan(initialR);

    growSnowballByMass(ball, 99999, false);
    expect(ball.radius).toBeLessThanOrEqual(WINTER_CONFIG.maxBallRadiusDesktop);
  });

  it("caps extreme release velocities and settles under gravity onto supporting surfaces", () => {
    const vel = computeReleaseVelocity([
      { x: 0, y: 0, timeMs: 0 },
      { x: 500, y: -300, timeMs: 50 },
    ]);
    expect(Math.hypot(vel.vx, vel.vy)).toBeLessThanOrEqual(WINTER_CONFIG.maxReleaseSpeed + 1);

    const rng = createRng(303);
    const cardState = createSurfaceState("proj-1", 300, 24, false, 12, rng);
    const states = new Map<string, SnowSurfaceState>([
      ["proj-1", cardState],
      [BOTTOM_SURFACE_ID, createSurfaceState(BOTTOM_SURFACE_ID, 800, 48, true, 0, rng)],
    ]);
    const rects: SnowSurfaceRect[] = [
      { id: "proj-1", left: 100, top: 300, right: 400, bottom: 500, width: 300, height: 200, borderRadius: 12, isBottomBank: false, visible: true },
    ];

    const ball = createSnowball("drop-1", 250, 200, 16, false, 2);
    for (let i = 0; i < 80; i++) {
      stepSnowball(ball, 1 / 60, rects, states, 800, 700, false);
    }
    expect(ball.resting).toBe(true);
    expect(ball.surfaceId).toBe("proj-1");
    expect(ball.y).toBeLessThan(300);

    // Support lookup confirms bottom bank fallback outside card bounds
    const offCard = findSupportBelow(600, 100, 16, rects, states, 700);
    expect(offCard.surfaceId).toBe(BOTTOM_SURFACE_ID);
  });
});

describe("Winter Mode 2.0 — manual snowman construction, interaction & recovery", () => {
  it("forms 2-ball and 3-ball snowmen, rejects side-by-side balls, and handles multiple independent snowmen", () => {
    const rng = createRng(404);
    const snowmen: Snowman[] = [];
    let counter = 0;
    const nextId = () => `sm-${++counter}`;

    const base1 = createSnowball("b1", 200, 400, 24, false, 1);
    base1.resting = true;
    base1.surfaceId = "proj-1";

    const sideBySide = createSnowball("side", 280, 400, 18, false, 2);
    expect(isValidStackCandidate(sideBySide, base1)).toBe(false);

    const giantOnTiny = createSnowball("giant", 200, 340, 30, false, 3);
    const tiny = createSnowball("tiny", 200, 400, 10, false, 4);
    tiny.resting = true;
    expect(isValidStackCandidate(giantOnTiny, tiny)).toBe(false);

    const mid1 = createSnowball("m1", 204, 360, 19, false, 5);
    const balls = [base1, mid1];

    const res2 = tryStackDroppedBall(mid1, balls, snowmen, nextId, 8, rng);
    expect(res2.createdSnowman).not.toBeNull();
    expect(snowmen).toHaveLength(1);
    expect(snowmen[0].ballIds).toEqual(["b1", "m1"]);

    // Upgrade to 3-ball snowman
    const head1 = createSnowball("h1", 202, 330, 13, false, 6);
    balls.push(head1);
    const res3 = tryStackDroppedBall(head1, balls, snowmen, nextId, 8, rng);
    expect(res3.upgradedSnowman?.id).toBe(snowmen[0].id);
    expect(snowmen[0].ballIds).toHaveLength(3);
    expect(head1.role).toBe("head");

    // Second independent snowman far away
    const base2 = createSnowball("b2", 520, 400, 22, false, 7);
    base2.resting = true;
    base2.surfaceId = "proj-2";
    const head2 = createSnowball("h2", 522, 362, 15, false, 8);
    balls.push(base2, head2);
    const resOther = tryStackDroppedBall(head2, balls, snowmen, nextId, 8, rng);
    expect(resOther.createdSnowman).not.toBeNull();
    expect(snowmen).toHaveLength(2);

    // Detach head from 3-ball snowman steps it cleanly down to 2-ball snowman
    const detached = detachSnowmanHead(snowmen[0], balls, snowmen);
    expect(detached?.id).toBe("h1");
    expect(detached?.snowmanId).toBeNull();
    expect(snowmen[0].ballIds).toHaveLength(2);
    expect(snowmen).toHaveLength(2);

    // Click reaction triggers gentle wobble & arm wave without destroying
    triggerSnowmanClickReaction(snowmen[0]);
    expect(snowmen[0].waveTimer).toBeGreaterThan(0);
    stepSnowman(snowmen[0], balls, 0.05, 220, 340, true, rng);
    expect(snowmen[0].faceReveal).toBeGreaterThan(0);

    // Destroy snowman #1 returns recoverable snow mass while keeping snowman #2 intact
    const state1 = createSurfaceState("proj-1", 300, 24, false, 12, rng);
    state1.heights.fill(0);
    const states = new Map<string, SnowSurfaceState>([
      ["proj-1", state1],
      [BOTTOM_SURFACE_ID, createSurfaceState(BOTTOM_SURFACE_ID, 800, 48, true, 0, rng)],
    ]);
    const rects: SnowSurfaceRect[] = [
      { id: "proj-1", left: 100, top: 420, right: 400, bottom: 620, width: 300, height: 200, borderRadius: 12, isBottomBank: false, visible: true },
    ];

    const destroyed = destroySnowman(snowmen[0], balls, snowmen, rects, states, 720);
    expect(destroyed.removedBalls.length).toBe(2);
    expect(destroyed.totalMass).toBeGreaterThan(0);
    expect(totalSurfaceSnow(state1)).toBeGreaterThan(0);
    expect(snowmen).toHaveLength(1);
    expect(snowmen[0].ballIds).toEqual(["b2", "h2"]);
  });
});
