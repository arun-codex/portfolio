import type { AdaptiveQualityLevel, ViewportTier } from "../shared/performance";
import type { CardPhysicsConfig } from "./types";

/**
 * ID-1 inspired portrait badge proportions (54 mm × 85.6 mm × ~1.4 mm, 3 mm corner radius)
 * scaled into Three.js world units.
 */
export const CARD_DIMENSIONS = {
  width: 1.82,
  height: 2.88,
  thickness: 0.052,
  bevelThickness: 0.012,
  bevelSize: 0.012,
  cornerRadius: 0.105,
  slotWidth: 0.42,
  slotHeight: 0.1,
  slotOffsetFromTop: 0.18,
  clipHeight: 0.24,
  lanyardWidth: 0.23,
} as const;

export const CARD_COLORS = {
  obsidian: "#090D14",
  graphite: "#151B27",
  darkMetallic: "#222A38",
  primaryViolet: "#8B5CF6",
  softPurple: "#A78BFA",
  cyberBlue: "#3B82F6",
  mutedCyan: "#22D3EE",
  metallicSilver: "#CBD5E1",
  primaryText: "#F8FAFC",
  mutedText: "#94A3B8",
} as const;

export const CARD_BADGE_INFO = {
  brand: "ARUNX",
  monogram: "AX",
  label: "PORTFOLIO BADGE",
  name: "Arun Kumar",
  role: "Cybersecurity Student",
  secondaryRole: "Developer",
  education: "BCA • Parul University",
  interests: "SOC  |  Blue Team  |  Linux",
  backSubtitle: "Building in Public",
  backSkills: ["Cybersecurity", "Linux", "Networking", "Web Development"],
  backTagline: "Build. Learn. Secure.",
  website: "arunx.xyz",
  websiteUrl: "https://www.arunx.xyz/",
  github: "github.com/arun-codex",
  handle: "@arunx_xyz",
  badgeId: "ARUNX-001",
  profileImageUrl: "/images/profile.png",
} as const;

export const DEFAULT_PHYSICS_CONFIG: CardPhysicsConfig = {
  strapSegments: 10,
  segmentLength: 0.235,
  anchor: { x: 0, y: 3.18, z: 0 },
  gravity: -16.5,
  linearDamping: 0.978,
  angularDamping: 0.915,
  fixedDt: 1 / 60,
  maxSubsteps: 4,
  constraintIterations: 12,
  cardMass: 1.4,
  pivotToCenter: CARD_DIMENSIONS.height / 2 + 0.08,
  maxDragRadius: 2.35,
  maxSpeed: 28.0,
  maxAngularVelocity: 12.0,
  flipDurationSec: 0.85,
  sleepLinearThreshold: 0.0032,
  sleepAngularThreshold: 0.006,
  sleepFramesRequired: 42,
};

export const RETRACTABLE_LANYARD_CONFIG = {
  /** Safe max strap extension multiplier (spans 2560px+ viewports cleanly) */
  maxStretchFactor: 8.5,
  /** Smoothing factor when extending strap during drag */
  extendLerp: 0.36,
  /** Retractable reel return speed after release */
  retractLerp: 0.082,
  /** Gentle elastic edge margin in world units */
  edgeResistancePad: 0.65,
  /** Depth lift toward camera when grabbed */
  dragLiftZ: 0.46,
} as const;

export const INTERACTION_CONFIG = {
  clickThresholdPx: 8,
  maxVelocitySamples: 8,
  maxThrowVelocity: 22.0,
  initialSwingDeg: 6.5,
  hoverHint: "Drag to move · Click to flip",
} as const;

export const QUALITY_PRESETS: Record<
  Exclude<AdaptiveQualityLevel, "static">,
  {
    dprCap: number;
    textureWidth: number;
    textureHeight: number;
    strapSegments: number;
    bevelSegments: number;
    curveSegments: number;
  }
> = {
  high: {
    dprCap: 2,
    textureWidth: 1536,
    textureHeight: 2430,
    strapSegments: 12,
    bevelSegments: 4,
    curveSegments: 14,
  },
  medium: {
    dprCap: 1.5,
    textureWidth: 1024,
    textureHeight: 1620,
    strapSegments: 10,
    bevelSegments: 3,
    curveSegments: 10,
  },
  low: {
    dprCap: 1.0,
    textureWidth: 512,
    textureHeight: 810,
    strapSegments: 7,
    bevelSegments: 2,
    curveSegments: 8,
  },
};

export function getInitialCardQuality(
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
