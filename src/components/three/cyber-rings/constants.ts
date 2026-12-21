import type { PerformanceTier, RingConfig } from "./types";

export const CYBER_RING_COLORS = {
  primaryPurple: "#8B5CF6",
  secondaryViolet: "#A78BFA",
  cyberBlue: "#3B82F6",
  accentCyan: "#22D3EE",
  metallicSilver: "#CBD5E1",
  darkBackground: "#0B0F14",
} as const;

export const RING_CONFIGS: readonly RingConfig[] = [
  {
    id: "inner",
    radius: 1.13,
    tube: 0.011,
    rotationPeriodSec: 25,
    direction: -1, // clockwise
    tiltXDeg: 10,
    tiltYDeg: -6,
    tiltZDeg: 8,
    primaryColor: CYBER_RING_COLORS.primaryPurple,
    secondaryColor: CYBER_RING_COLORS.cyberBlue,
    opacity: 0.92,
    emissiveIntensity: 0.42,
    expansionScale: 1.05,
    introDelaySec: 0.2,
  },
  {
    id: "middle",
    radius: 1.33,
    tube: 0.0085,
    rotationPeriodSec: 38,
    direction: 1, // counterclockwise
    tiltXDeg: 30,
    tiltYDeg: 8,
    tiltZDeg: -19,
    primaryColor: CYBER_RING_COLORS.accentCyan,
    secondaryColor: CYBER_RING_COLORS.secondaryViolet,
    opacity: 0.72,
    emissiveIntensity: 0.36,
    expansionScale: 1.08,
    introDelaySec: 0.4,
  },
  {
    id: "outer",
    radius: 1.54,
    tube: 0.012,
    rotationPeriodSec: 54,
    direction: -1, // slow cinematic clockwise
    tiltXDeg: 43,
    tiltYDeg: -10,
    tiltZDeg: 26,
    primaryColor: CYBER_RING_COLORS.metallicSilver,
    secondaryColor: CYBER_RING_COLORS.cyberBlue,
    opacity: 0.64,
    emissiveIntensity: 0.24,
    expansionScale: 1.1,
    introDelaySec: 0.6,
  },
] as const;

export const INTERACTION_LIMITS = {
  maxRotationXDeg: 8,
  maxRotationYDeg: 10,
  photoTranslatePx: 3,
  ringTranslatePx: 8,
  scanDurationSec: 1.5,
  scanCooldownSec: 2.2,
  clickDurationSec: 1.75,
  introNodesDelaySec: 0.8,
  introPacketsDelaySec: 1.0,
  introSettleSec: 1.25,
  cameraFovDeg: 38,
} as const;

export const TIER_SETTINGS: Record<
  PerformanceTier,
  {
    dprCap: number;
    packetCount: number;
    canvasScale: number;
    ringRadii: readonly [number, number, number];
    tiltScale: number;
    radialSegments: number;
    tubularSegments: number;
    enablePointerParallax: boolean;
    enableDetailTicks: boolean;
  }
> = {
  desktop: {
    dprCap: 2,
    packetCount: 7,
    canvasScale: 1.84,
    ringRadii: [1.13, 1.33, 1.54],
    tiltScale: 1.0,
    radialSegments: 12,
    tubularSegments: 112,
    enablePointerParallax: true,
    enableDetailTicks: true,
  },
  laptop: {
    dprCap: 1.75,
    packetCount: 6,
    canvasScale: 1.72,
    ringRadii: [1.11, 1.28, 1.46],
    tiltScale: 0.9,
    radialSegments: 10,
    tubularSegments: 96,
    enablePointerParallax: true,
    enableDetailTicks: true,
  },
  tablet: {
    dprCap: 1.5,
    packetCount: 4,
    canvasScale: 1.56,
    ringRadii: [1.08, 1.22, 1.36],
    tiltScale: 0.78,
    radialSegments: 8,
    tubularSegments: 72,
    enablePointerParallax: false,
    enableDetailTicks: false,
  },
  mobile: {
    dprCap: 1.25,
    packetCount: 3,
    canvasScale: 1.36,
    ringRadii: [1.055, 1.135, 1.215],
    tiltScale: 0.62,
    radialSegments: 8,
    tubularSegments: 56,
    enablePointerParallax: false,
    enableDetailTicks: false,
  },
};

export const PACKET_PALETTE = [
  CYBER_RING_COLORS.accentCyan,
  CYBER_RING_COLORS.primaryPurple,
  CYBER_RING_COLORS.cyberBlue,
  CYBER_RING_COLORS.secondaryViolet,
] as const;

export const DEG_TO_RAD = Math.PI / 180;
