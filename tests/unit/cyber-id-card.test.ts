import { describe, expect, it, vi } from "vitest";
import QRCode from "qrcode";
import { CardPhysicsEngine } from "@/components/three/id-card/CardPhysics";
import {
  CARD_BADGE_INFO,
  CARD_DIMENSIONS,
  getInitialCardQuality,
  INTERACTION_CONFIG,
} from "@/components/three/id-card/constants";
import {
  emitIdCardEvent,
  subscribeIdCardEvents,
} from "@/components/three/shared/interactionEvents";

describe("Phase 3: CardPhysicsEngine (Deterministic Fixed-Timestep Verlet)", () => {
  it("keeps the upper lanyard anchor pinned strictly during gravity and drag", () => {
    const engine = new CardPhysicsEngine({ strapSegments: 8 });
    const anchor = { ...engine.config.anchor };

    engine.applyInitialSwing(10);
    for (let i = 0; i < 60; i++) {
      engine.step(1 / 60);
    }
    expect(engine.strapNodes[0].x).toBe(anchor.x);
    expect(engine.strapNodes[0].y).toBe(anchor.y);
    expect(engine.strapNodes[0].z).toBe(anchor.z);

    engine.startDrag({ x: 0, y: -1, z: 0 });
    engine.updateDragTarget({ x: 2.2, y: 0.4, z: 0 });
    for (let i = 0; i < 30; i++) {
      engine.step(1 / 60);
    }
    expect(engine.strapNodes[0].x).toBe(anchor.x);
    expect(engine.strapNodes[0].y).toBe(anchor.y);
  });

  it("maintains finite strap constraints without detachment or explosions", () => {
    const engine = new CardPhysicsEngine({ strapSegments: 10 });
    engine.startDrag({ x: 0, y: -1.2, z: 0 });
    engine.updateDragTarget({ x: 4.5, y: 2.5, z: 0 }); // intentionally outside max range
    for (let i = 0; i < 40; i++) {
      engine.step(1 / 60);
    }
    engine.endDrag(25, -18); // intentionally huge throw velocity (must be clamped)
    for (let i = 0; i < 180; i++) {
      const snap = engine.step(1 / 60);
      expect(Number.isFinite(snap.cardPos.x)).toBe(true);
      expect(Number.isFinite(snap.cardPos.y)).toBe(true);
      expect(Number.isFinite(snap.tiltZ)).toBe(true);

      // Check clip-to-card-center distance remains bounded
      const dist = Math.hypot(
        snap.cardPos.x - snap.clipPos.x,
        snap.cardPos.y - snap.clipPos.y,
        snap.cardPos.z - snap.clipPos.z
      );
      expect(dist).toBeLessThan(engine.config.pivotToCenter * 1.18);
    }
  });

  it("preserves initial grab offset when dragging begins", () => {
    const engine = new CardPhysicsEngine();
    const initial = engine.getSnapshot().cardPos;
    // Grab near the right edge of the card, not center
    engine.startDrag({ x: initial.x + 0.6, y: initial.y - 0.3, z: 0 });
    engine.updateDragTarget({ x: initial.x + 0.6, y: initial.y - 0.3, z: 0 });
    const after = engine.step(1 / 60).cardPos;
    expect(after.x).toBeCloseTo(initial.x, 1);
    expect(after.y).toBeCloseTo(initial.y, 1);
  });

  it("toggles front/back flip smoothly and settles to PI and back to 0", () => {
    const engine = new CardPhysicsEngine();
    expect(engine.getIsFlipped()).toBe(false);

    expect(engine.toggleFlip()).toBe(true);
    let snap = engine.getSnapshot();
    for (let i = 0; i < 120; i++) {
      snap = engine.step(1 / 60);
    }
    expect(snap.isFlipped).toBe(true);
    expect(snap.flipAngle).toBeCloseTo(Math.PI, 1);

    expect(engine.toggleFlip()).toBe(false);
    for (let i = 0; i < 120; i++) {
      snap = engine.step(1 / 60);
    }
    expect(snap.isFlipped).toBe(false);
    expect(snap.flipAngle).toBeCloseTo(0, 1);
  });

  it("sleeps automatically when stationary and wakes on drag or nudge", () => {
    const engine = new CardPhysicsEngine();
    engine.reset(false);
    expect(engine.isSleeping()).toBe(true);

    engine.nudge(1.8, 0);
    expect(engine.isSleeping()).toBe(false);

    // Run until settled
    for (let i = 0; i < 600; i++) {
      engine.step(1 / 60);
    }
    expect(engine.isSleeping()).toBe(true);
  });

  it("recovers safely from NaN states and clamps oversized frame deltas", () => {
    const engine = new CardPhysicsEngine();
    engine.cardNode.x = Number.NaN;
    const recovered = engine.step(1 / 60);
    expect(Number.isFinite(recovered.cardPos.x)).toBe(true);

    const before = engine.getSnapshot();
    engine.applyInitialSwing(8);
    const afterBigDt = engine.step(10.0); // clamped internally
    expect(Number.isFinite(afterBigDt.cardPos.y)).toBe(true);
    expect(afterBigDt.cardPos.y).toBeLessThan(before.clipPos.y);
  });

  it("uses verified ID-1 proportions and non-sensitive public portfolio branding", () => {
    const ratio = CARD_DIMENSIONS.height / CARD_DIMENSIONS.width;
    expect(ratio).toBeCloseTo(85.6 / 54, 1);
    expect(CARD_BADGE_INFO.websiteUrl).toBe("https://www.arunx.xyz/");
    expect(CARD_BADGE_INFO.name).toBe("Arun Kumar");
    expect(INTERACTION_CONFIG.clickThresholdPx).toBeGreaterThanOrEqual(6);
    expect(INTERACTION_CONFIG.clickThresholdPx).toBeLessThanOrEqual(10);
  });

  it("selects quality tiers accurately for reduced motion and WebGL availability", () => {
    expect(getInitialCardQuality("desktop", true, false, true)).toBe("static");
    expect(getInitialCardQuality("desktop", false, false, false)).toBe("static");
    expect(getInitialCardQuality("mobile", false, false, true)).toBe("low");
    expect(getInitialCardQuality("tablet", false, false, true)).toBe("medium");
    expect(getInitialCardQuality("desktop", false, false, true)).toBe("high");
  });

  it("generates a real QR code matrix encoding https://www.arunx.xyz/", () => {
    const qr = QRCode.create(CARD_BADGE_INFO.websiteUrl, { errorCorrectionLevel: "M" });
    expect(qr.modules.size).toBeGreaterThanOrEqual(21);
    expect(qr.segments.length).toBeGreaterThan(0);
    // Confirm actual encoded data payload matches exact portfolio URL
    const segmentData = qr.segments
      .map((s) => (s as { data?: Uint8Array | string }).data)
      .map((d) => (typeof d === "string" ? d : d ? new TextDecoder().decode(d) : ""))
      .join("");
    expect(segmentData).toBe("https://www.arunx.xyz/");
  });

  it("emits and unsubscribes decoupled ID card network events", () => {
    const handler = vi.fn();
    const unsub = subscribeIdCardEvents(handler);
    emitIdCardEvent("drag-start", { screenX: 900, screenY: 500 });
    emitIdCardEvent("release", { screenX: 950, screenY: 520 });
    emitIdCardEvent("flip");
    expect(handler).toHaveBeenCalledTimes(3);
    unsub();
    emitIdCardEvent("flip");
    expect(handler).toHaveBeenCalledTimes(3);
  });
});
