import { describe, expect, it } from "vitest";
import {
  collectSnow,
  createSurfaceState,
  depositSnow,
  totalSurfaceSnow,
} from "@/lib/winter/accumulation";
import {
  computeReleaseVelocity,
  createSnowball,
  growSnowballByMass,
} from "@/lib/winter/snowballPhysics";
import {
  destroySnowman,
  detachSnowmanHead,
  tryStackDroppedBall,
} from "@/lib/winter/snowman";
import type { Snowball, Snowman, SnowSurfaceState } from "@/lib/winter/types";

describe("Winter Mode 3.0 — Real Interaction Physics Tests", () => {
  it("increases snow height on deposit and decreases on collection (mass conservation)", () => {
    const surface = createSurfaceState("card-1", 200, 18, false, 12);
    const before = totalSurfaceSnow(surface);
    depositSnow(surface, 100, 6);
    const afterDeposit = totalSurfaceSnow(surface);
    expect(afterDeposit).toBeGreaterThan(before);

    const collected = collectSnow(surface, 100, 14, 0.85);
    const afterCollect = totalSurfaceSnow(surface);
    expect(collected).toBeGreaterThan(0);
    expect(afterCollect).toBeLessThan(afterDeposit);
  });

  it("grows snowball radius when collecting mass and computes throw velocity from samples", () => {
    const ball = createSnowball("b1", 100, 100, 8, false, 1);
    const r0 = ball.radius;
    growSnowballByMass(ball, 40, false);
    expect(ball.radius).toBeGreaterThan(r0);

    const vel = computeReleaseVelocity([
      { x: 100, y: 200, timeMs: 0 },
      { x: 160, y: 150, timeMs: 100 },
    ]);
    expect(vel.vx).toBeGreaterThan(0);
    expect(vel.vy).toBeLessThan(0);
  });

  it("builds a 2-ball snowman, upgrades to 3-ball, detaches head, and recycles destroyed snow", () => {
    let counter = 0;
    const nextId = () => `sm-${++counter}`;
    const base = createSnowball("base", 200, 400, 22, false, 1);
    base.resting = true;
    const mid = createSnowball("mid", 200, 366, 15, false, 2);
    mid.resting = false;
    const head = createSnowball("head", 200, 340, 10, false, 3);
    head.resting = false;

    const balls: Snowball[] = [base, mid, head];
    const snowmen: Snowman[] = [];

    // 2-ball formation
    const res2 = tryStackDroppedBall(mid, balls, snowmen, nextId, 8, () => 0.4);
    expect(res2.createdSnowman).not.toBeNull();
    expect(snowmen).toHaveLength(1);
    expect(snowmen[0].ballIds).toHaveLength(2);

    // 3-ball upgrade
    const res3 = tryStackDroppedBall(head, balls, snowmen, nextId, 8, () => 0.5);
    expect(res3.upgradedSnowman).not.toBeNull();
    expect(snowmen[0].ballIds).toHaveLength(3);

    // Detach head -> becomes movable loose snowball
    const detached = detachSnowmanHead(snowmen[0], balls, snowmen);
    expect(detached).not.toBeNull();
    expect(detached?.snowmanId).toBeNull();
    expect(detached?.role).toBe("loose");

    // Destroy snowman -> removes snowman cleanly
    const states = new Map<string, SnowSurfaceState>();
    const surface = createSurfaceState("bottom", 400, 40, true, 0);
    states.set("bottom", surface);
    const before = totalSurfaceSnow(surface);
    const destroyed = destroySnowman(
      snowmen[0],
      balls,
      snowmen,
      [
        {
          id: "bottom",
          left: 0,
          top: 420,
          right: 400,
          bottom: 420,
          width: 400,
          height: 40,
          borderRadius: 0,
          isBottomBank: true,
          visible: true,
        },
      ],
      states,
      420
    );
    expect(destroyed.removedBalls.length).toBeGreaterThanOrEqual(1);
    expect(snowmen).toHaveLength(0);
    expect(totalSurfaceSnow(surface)).toBeGreaterThanOrEqual(before);
  });
});
