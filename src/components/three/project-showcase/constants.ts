import type { AdaptiveQualityLevel, ViewportTier } from "../shared/performance";
import type { LaptopOrientationLimits } from "./types";

export const LAPTOP_COLORS = {
  chassis: "#202632",
  darkAluminium: "#303746",
  keyboard: "#10141C",
  trackpad: "#252D39",
  bezel: "#080B10",
  metallicEdge: "#64748B",
  accentPurple: "#8B5CF6",
  accentCyan: "#22D3EE",
  textLight: "#F8FAFC",
} as const;

/**
 * Physical-inspired 16:10 ultrabook proportions scaled into Three.js world units.
 */
export const LAPTOP_DIMENSIONS = {
  baseWidth: 3.45,
  baseDepth: 2.34,
  baseThickness: 0.088,
  baseRadius: 0.12,
  lidWidth: 3.45,
  lidHeight: 2.22,
  lidThickness: 0.056,
  screenMarginX: 0.13,
  screenMarginTop: 0.14,
  screenMarginBottom: 0.18,
  openAngleDeg: 108, // relative to closed (0° closed -> 108° natural open angle)
  initialPartialAngleDeg: 22,
  hingeRadius: 0.048,
} as const;

export const LAPTOP_ANIMATION = {
  openingDurationSec: 1.4,
  projectSwitchFadeSec: 0.42,
  clickThresholdPx: 8,
  defaultYawDeg: -14,
  defaultPitchDeg: 10,
} as const;

export const DEG_TO_RAD = Math.PI / 180;

export const LAPTOP_LIMITS: LaptopOrientationLimits = {
  maxYawRad: 44 * DEG_TO_RAD,
  minPitchRad: -8 * DEG_TO_RAD,
  maxPitchRad: 22 * DEG_TO_RAD,
  hoverYawRad: 7 * DEG_TO_RAD,
  hoverPitchRad: 4 * DEG_TO_RAD,
};

export const SHOWCASE_QUALITY_PRESETS: Record<
  Exclude<AdaptiveQualityLevel, "static">,
  {
    dprCap: number;
    bevelSegments: number;
    curveSegments: number;
    screenCanvasWidth: number;
    screenCanvasHeight: number;
    detailedKeyboard: boolean;
  }
> = {
  high: {
    dprCap: 1.75,
    bevelSegments: 3,
    curveSegments: 12,
    screenCanvasWidth: 1280,
    screenCanvasHeight: 800,
    detailedKeyboard: true,
  },
  medium: {
    dprCap: 1.35,
    bevelSegments: 2,
    curveSegments: 8,
    screenCanvasWidth: 1024,
    screenCanvasHeight: 640,
    detailedKeyboard: true,
  },
  low: {
    dprCap: 1.0,
    bevelSegments: 1,
    curveSegments: 6,
    screenCanvasWidth: 768,
    screenCanvasHeight: 480,
    detailedKeyboard: false,
  },
};

export function getInitialShowcaseQuality(
  tier: ViewportTier,
  reducedMotion: boolean,
  lowPower: boolean,
  webglSupported: boolean
): AdaptiveQualityLevel {
  if (reducedMotion || !webglSupported) return "static";
  if (lowPower || tier === "mobile") return "low";
  if (tier === "tablet") return "medium";
  return "high";
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
