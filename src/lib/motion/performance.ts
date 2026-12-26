/**
 * ARUNX 3D Mode 3.0 — Adaptive Performance & Quality System (Phase D)
 * Tiers: ULTRA | HIGH | BALANCED | LOW
 * Optimized for NVIDIA GTX 1650 (4GB VRAM) as target desktop baseline and weaker devices.
 */
import {
  AdaptiveQualityController,
  detectWebGLSupport,
  getViewportTier,
  isLowPowerDevice,
  type AdaptiveQualityLevel,
} from "@/components/three/shared/performance";
import { isReducedMotionPreferred } from "./accessibility";

export type QualityTier = "ULTRA" | "HIGH" | "BALANCED" | "LOW";

export interface QualityProfile {
  tier: QualityTier;
  legacyLevel: AdaptiveQualityLevel;
  maxDpr: number;
  particleScale: number;
  enableParallax: boolean;
  enableReflections: boolean;
  enableCursorEffects: boolean;
  enableSmoothScroll: boolean;
  enableAmbientGlow: boolean;
}

export const QUALITY_PROFILES: Record<QualityTier, QualityProfile> = {
  ULTRA: {
    tier: "ULTRA",
    legacyLevel: "high",
    maxDpr: 2,
    particleScale: 1,
    enableParallax: true,
    enableReflections: true,
    enableCursorEffects: true,
    enableSmoothScroll: true,
    enableAmbientGlow: true,
  },
  HIGH: {
    tier: "HIGH",
    legacyLevel: "high",
    maxDpr: 1.75,
    particleScale: 0.85,
    enableParallax: true,
    enableReflections: true,
    enableCursorEffects: true,
    enableSmoothScroll: true,
    enableAmbientGlow: true,
  },
  BALANCED: {
    tier: "BALANCED",
    legacyLevel: "medium",
    maxDpr: 1.35,
    particleScale: 0.55,
    enableParallax: true,
    enableReflections: false,
    enableCursorEffects: false,
    enableSmoothScroll: false,
    enableAmbientGlow: true,
  },
  LOW: {
    tier: "LOW",
    legacyLevel: "low",
    maxDpr: 1,
    particleScale: 0.25,
    enableParallax: false,
    enableReflections: false,
    enableCursorEffects: false,
    enableSmoothScroll: false,
    enableAmbientGlow: false,
  },
};

export function detectInitialQualityTier(): QualityTier {
  if (typeof window === "undefined") return "HIGH";
  if (isReducedMotionPreferred()) return "LOW";
  if (!detectWebGLSupport()) return "LOW";

  const viewport = getViewportTier(window.innerWidth);
  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = typeof nav.hardwareConcurrency === "number" ? nav.hardwareConcurrency : 4;
  const mem = typeof nav.deviceMemory === "number" ? nav.deviceMemory : 8;

  if (isLowPowerDevice() || viewport === "mobile") {
    return cores <= 4 || mem <= 4 ? "LOW" : "BALANCED";
  }

  if (viewport === "tablet") {
    return "BALANCED";
  }

  // Desktop / Laptop: GTX 1650 class (6+ cores, 8GB+ RAM) hits HIGH by default;
  // only top-tier workstations (10+ cores, 16GB+ RAM) start at ULTRA.
  if (cores >= 10 && mem >= 16 && window.innerWidth >= 1440) {
    return "ULTRA";
  }

  if (cores >= 6 && mem >= 8) {
    return "HIGH";
  }

  return "BALANCED";
}

export function legacyLevelToQualityTier(level: AdaptiveQualityLevel): QualityTier {
  switch (level) {
    case "high":
      return "HIGH";
    case "medium":
      return "BALANCED";
    case "low":
    case "static":
    default:
      return "LOW";
  }
}

export function createAdaptiveQualityMonitor(initialTier: QualityTier) {
  const controller = new AdaptiveQualityController(QUALITY_PROFILES[initialTier].legacyLevel);
  let currentTier: QualityTier = initialTier;

  return {
    getTier(): QualityTier {
      return currentTier;
    },
    getProfile(): QualityProfile {
      return QUALITY_PROFILES[currentTier];
    },
    sample(dtSeconds: number): QualityTier | null {
      const nextLegacy = controller.sample(dtSeconds);
      if (!nextLegacy) return null;
      const nextTier = legacyLevelToQualityTier(nextLegacy);
      if (nextTier === currentTier) return null;
      currentTier = nextTier;
      return nextTier;
    },
    reset(tier: QualityTier) {
      currentTier = tier;
      controller.setLevel(QUALITY_PROFILES[tier].legacyLevel);
    },
  };
}
