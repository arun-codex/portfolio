import { describe, expect, it, vi } from "vitest";
import {
  createSeededRandom,
  getInitialQuality,
  NETWORK_RIPPLE,
  QUALITY_BUDGETS,
} from "@/components/three/cyber-network/constants";
import {
  computeExclusionMultiplier,
  createNodeCollection,
  stepNodes,
} from "@/components/three/cyber-network/NetworkNodes";
import { NetworkConnectionsManager } from "@/components/three/cyber-network/NetworkConnections";
import { NetworkPacketsManager } from "@/components/three/cyber-network/NetworkPackets";
import { NetworkRippleManager } from "@/components/three/cyber-network/NetworkRipple";
import { SpatialGrid } from "@/components/three/cyber-network/SpatialGrid";
import {
  AdaptiveQualityController,
} from "@/components/three/shared/performance";
import {
  emitCyberRingEvent,
  subscribeCyberRingEvents,
} from "@/components/three/shared/interactionEvents";

describe("Phase 2: SpatialGrid", () => {
  it("indexes and queries nearby points across adjacent cells", () => {
    const grid = new SpatialGrid(2);
    grid.insert(0, 0.2, 0.2, 0.1);
    grid.insert(1, 1.9, 0.3, 0.1);
    grid.insert(2, 10, 10, 10);

    const out: number[] = [];
    grid.queryNearby(0.5, 0.2, 0.1, out);
    expect(out).toContain(0);
    expect(out).toContain(1);
    expect(out).not.toContain(2);

    grid.clear();
    grid.queryNearby(0.5, 0.2, 0.1, out);
    expect(out).toHaveLength(0);
  });
});

describe("Phase 2: Deterministic Node Simulation", () => {
  it("produces deterministic layouts from the same seed across all 3 depth layers", () => {
    const a = createNodeCollection(60, 10, 6, 2.5, 999);
    const b = createNodeCollection(60, 10, 6, 2.5, 999);
    expect(a.length).toBe(60);
    expect(a[0].x).toBeCloseTo(b[0].x, 6);
    expect(a[10].z).toBeCloseTo(b[10].z, 6);

    const layers = new Set(a.map((n) => n.layer));
    expect(layers).toEqual(new Set(["distant", "primary", "foreground"]));
  });

  it("advances positions smoothly and clamps large dt spikes", () => {
    const nodes = createNodeCollection(10, 6, 4, 2.5, 42);
    const beforeX = nodes[0].x;
    const beforeY = nodes[0].y;
    stepNodes(nodes, 5.0, 1.0, 6, 4); // clamped internally to 0.05s
    const moveDist = Math.hypot(nodes[0].x - beforeX, nodes[0].y - beforeY);
    expect(moveDist).toBeGreaterThan(0);
    expect(moveDist).toBeLessThan(0.5);
  });

  it("attenuates opacity inside screen-space exclusion zones", () => {
    const zones = [
      { centerX: 200, centerY: 200, radiusX: 100, radiusY: 100, attenuation: 0.15 },
    ];
    expect(computeExclusionMultiplier(200, 200, zones)).toBeCloseTo(0.15, 2);
    expect(computeExclusionMultiplier(600, 600, zones)).toBe(1);
    const mid = computeExclusionMultiplier(250, 200, zones);
    expect(mid).toBeGreaterThan(0.15);
    expect(mid).toBeLessThan(1);
  });
});

describe("Phase 2: Connections, Packets & Ripples", () => {
  it("caps neighbors per node and populates adjacency cleanly", () => {
    const nodes = createNodeCollection(40, 4, 3, 2.8, 7);
    const mgr = new NetworkConnectionsManager(40, 3, 2.8);
    mgr.recomputeTopology(nodes, 3);
    expect(mgr.getActiveEdgeCount()).toBeGreaterThan(0);
    for (const [, list] of mgr.adjacency.entries()) {
      expect(list.length).toBeLessThanOrEqual(3);
    }
    mgr.dispose();
  });

  it("reuses pooled packets and safely handles dropped/empty connections", () => {
    const nodes = createNodeCollection(16, 4, 3, 2.8, 12);
    const connMgr = new NetworkConnectionsManager(16, 3, 2.8);
    connMgr.recomputeTopology(nodes, 3);
    const packetMgr = new NetworkPacketsManager(4);
    expect(packetMgr.packets).toHaveLength(4);

    packetMgr.spawnDirectedBurst(
      connMgr.connections[0].a,
      connMgr.adjacency,
      2
    );
    const active = packetMgr.update(
      0.1,
      nodes,
      connMgr.connections,
      connMgr.adjacency,
      0,
      0,
      0,
      1.0
    );
    expect(active).toBeGreaterThan(0);
    packetMgr.dispose();
    connMgr.dispose();
  });

  it("propagates ripples up to maxHops, enforces cooldown, and limits concurrency", () => {
    const adjacency = new Map<number, number[]>([
      [0, [1]],
      [1, [0, 2]],
      [2, [1, 3]],
      [3, [2, 4]],
      [4, [3]],
    ]);
    const rippleMgr = new NetworkRippleManager();
    expect(rippleMgr.trigger(0, adjacency, 1.0, false)).toBe(true);
    expect(rippleMgr.activeRipples[0].hopMap.get(3)).toBe(3);
    expect(rippleMgr.activeRipples[0].hopMap.has(4)).toBe(false); // beyond maxHops=3

    // Immediate non-sync click blocked by cooldown
    expect(rippleMgr.trigger(2, adjacency, 1.1, false)).toBe(false);

    // Sync pulse bypasses cooldown and respects maxConcurrent=2
    expect(rippleMgr.trigger(1, adjacency, 1.1, true)).toBe(true);
    expect(rippleMgr.trigger(2, adjacency, 1.2 + NETWORK_RIPPLE.cooldownSec, true)).toBe(true);
    expect(rippleMgr.activeRipples.length).toBeLessThanOrEqual(NETWORK_RIPPLE.maxConcurrent);
  });
});

describe("Phase 2: Quality, PRNG & Phase 1 Event Bridge", () => {
  it("selects appropriate initial quality per tier, power, and reduced motion", () => {
    expect(getInitialQuality("desktop", true, false, true)).toBe("static");
    expect(getInitialQuality("desktop", false, false, false)).toBe("static");
    expect(getInitialQuality("mobile", false, false, true)).toBe("low");
    expect(getInitialQuality("laptop", false, false, true)).toBe("medium");
    expect(getInitialQuality("desktop", false, false, true)).toBe("high");
    expect(QUALITY_BUDGETS.high.nodeCount).toBeGreaterThan(QUALITY_BUDGETS.medium.nodeCount);
    expect(QUALITY_BUDGETS.medium.nodeCount).toBeGreaterThan(QUALITY_BUDGETS.low.nodeCount);
  });

  it("downgrades adaptive quality only after sustained low FPS with hysteresis", () => {
    const ctrl = new AdaptiveQualityController("high");
    // 1 window of slow frames shouldn't immediately switch
    for (let i = 0; i < 30; i++) {
      expect(ctrl.sample(0.06)).toBeNull();
    }
    // Sustained second slow window triggers downgrade to medium
    let downgrade: string | null = null;
    for (let i = 0; i < 30; i++) {
      const next = ctrl.sample(0.06);
      if (next) downgrade = next;
    }
    expect(downgrade).toBe("medium");
    expect(ctrl.getLevel()).toBe("medium");
  });

  it("delivers typed CyberRing events cleanly and supports unsubscribe", () => {
    const handler = vi.fn();
    const unsub = subscribeCyberRingEvents(handler);
    emitCyberRingEvent("hover-scan", { centerX: 900, centerY: 420, radius: 160 });
    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler.mock.calls[0][0].type).toBe("hover-scan");

    unsub();
    emitCyberRingEvent("click-pulse");
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("creates repeatable pseudo-random sequences", () => {
    const r1 = createSeededRandom(12345);
    const r2 = createSeededRandom(12345);
    expect([r1(), r1(), r1()]).toEqual([r2(), r2(), r2()]);
  });
});
