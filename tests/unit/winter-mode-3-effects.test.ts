import { describe, expect, it } from "vitest";
import {
  breakIcicleAt,
  stepIciclesAndShards,
  syncIciclesForSurfaces,
  type IceShard,
  type Icicle,
} from "@/lib/winter/icicles";
import { createFrostState, stepFrost } from "@/lib/winter/frost";

describe("Winter Mode 3.0 — Breakable Icicles & Interactive Frost", () => {
  it("spawns edge icicles, breaks into falling shards, and regrows", () => {
    const icicles: Icicle[] = [];
    const shards: IceShard[] = Array.from({ length: 12 }, () => ({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 2,
      rotation: 0,
      rotVel: 0,
      life: 0,
      maxLife: 0.6,
      active: false,
    }));

    syncIciclesForSurfaces(
      icicles,
      [
        {
          id: "card-1",
          left: 40,
          top: 100,
          right: 340,
          bottom: 240,
          width: 300,
          height: 140,
          borderRadius: 12,
          isBottomBank: false,
          visible: true,
        },
      ],
      () => 0.5,
      8
    );

    expect(icicles.length).toBeGreaterThanOrEqual(2);
    const broke = breakIcicleAt(icicles[0], 60, 240, shards, () => 0.5);
    expect(broke).toBe(true);
    expect(icicles[0].broken).toBe(true);
    expect(shards.some((s) => s.active)).toBe(true);

    // Step past regrow delay
    stepIciclesAndShards(icicles, shards, 13);
    expect(icicles[0].broken).toBe(false);
  });

  it("clears frost locally near active pointer and regenerates when inactive", () => {
    const frost = createFrostState();
    stepFrost(frost, 0.2, 20, 700, true);
    expect(frost.clearAlpha).toBeGreaterThan(0);

    stepFrost(frost, 2, 20, 700, false);
    expect(frost.clearAlpha).toBe(0);
  });
});
