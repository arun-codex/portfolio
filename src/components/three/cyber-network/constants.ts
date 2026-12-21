import type { AdaptiveQualityLevel, ViewportTier } from "../shared/performance";
import type { QualityBudget } from "./types";

export const NETWORK_COLORS = {
  bgDeep: "#080B10",
  bgPrimary: "#0B0F14",
  bgElevated: "#10141D",
  primaryPurple: "#8B5CF6",
  secondaryIndigo: "#6366F1",
  activeCyan: "#22D3EE",
  packetBlue: "#38BDF8",
  highlightViolet: "#A78BFA",
  neutralSlate: "#94A3B8",
} as const;

export const NETWORK_CAMERA = {
  fovDeg: 45,
  positionZ: 14,
  near: 0.5,
  far: 45,
  worldHalfHeightBase: 5.8,
} as const;

export const NETWORK_TOPOLOGY = {
  /** Recompute spatial connections at ~12 Hz instead of every frame. */
  updateIntervalSec: 0.085,
  /** Hysteresis ratio prevents flicker when nodes cross the distance threshold. */
  disconnectHysteresis: 1.18,
  /** Smooth fade rate per second for dynamic edges. */
  edgeFadeSpeed: 2.6,
} as const;

export const NETWORK_RIPPLE = {
  durationSec: 1.6,
  cooldownSec: 0.65,
  maxHops: 3,
  maxConcurrent: 2,
  hopDelaySec: 0.22,
} as const;

export const QUALITY_BUDGETS: Record<Exclude<AdaptiveQualityLevel, "static">, QualityBudget> = {
  high: {
    nodeCount: 164,
    maxConnectionsPerNode: 3,
    packetCount: 12,
    dprCap: 1.5,
    connectionRadius: 2.45,
    maxTempCursorLinks: 4,
    cursorRadiusPx: 155,
    enablePointerParallax: true,
  },
  medium: {
    nodeCount: 108,
    maxConnectionsPerNode: 3,
    packetCount: 8,
    dprCap: 1.25,
    connectionRadius: 2.65,
    maxTempCursorLinks: 3,
    cursorRadiusPx: 130,
    enablePointerParallax: true,
  },
  low: {
    nodeCount: 44,
    maxConnectionsPerNode: 2,
    packetCount: 3,
    dprCap: 1.0,
    connectionRadius: 3.1,
    maxTempCursorLinks: 0,
    cursorRadiusPx: 0,
    enablePointerParallax: false,
  },
};

export function getInitialQuality(
  tier: ViewportTier,
  reducedMotion: boolean,
  lowPower: boolean,
  webglSupported: boolean
): AdaptiveQualityLevel {
  if (reducedMotion || !webglSupported) return "static";
  if (lowPower || tier === "mobile") return "low";
  if (tier === "tablet" || tier === "laptop") return "medium";
  return "high";
}

export const LAYER_RATIOS = {
  distant: 0.34,
  primary: 0.5,
  foreground: 0.16,
} as const;

export const LAYER_PARALLAX = {
  distant: { scroll: 0.00055, pointer: 0.18 },
  primary: { scroll: 0.00115, pointer: 0.38 },
  foreground: { scroll: 0.0019, pointer: 0.62 },
} as const;

export const PACKET_COLORS: readonly [number, number, number][] = [
  [0.133, 0.827, 0.933], // #22D3EE cyan
  [0.22, 0.741, 0.973], // #38BDF8 sky blue
  [0.545, 0.361, 0.965], // #8B5CF6 purple
  [0.655, 0.545, 0.98], // #A78BFA violet
];

/** Deterministic seeded PRNG (mulberry32) for repeatable layouts and unit tests. */
export function createSeededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
