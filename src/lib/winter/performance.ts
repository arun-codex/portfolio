import type { WinterQualityTier } from "./types";

export function detectWinterQualityTier(width: number): WinterQualityTier {
  if (width >= 1024) return "desktop";
  if (width >= 768) return "tablet";
  return "mobile";
}

export function getAdaptiveParticleCount(
  width: number,
  height: number,
  is3DActive: boolean
): number {
  const tier = detectWinterQualityTier(width);
  const areaScale = Math.min(1.25, Math.max(0.65, (width * height) / (1440 * 900)));

  let base: number;
  if (tier === "mobile") {
    base = Math.round(28 * Math.min(1.35, Math.max(0.68, width / 390)));
    base = Math.max(18, Math.min(42, base));
  } else if (tier === "tablet") {
    base = Math.round(60 * areaScale);
    base = Math.max(40, Math.min(72, base));
  } else {
    base = Math.round(84 * areaScale);
    base = Math.max(52, Math.min(108, base));
  }

  return is3DActive ? Math.max(18, Math.round(base * 0.72)) : base;
}

export function getWinterDprCap(): number {
  if (typeof window === "undefined") return 1;
  return Math.min(2, window.devicePixelRatio || 1);
}

export function prefersReducedMotionNow(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return Boolean(window.matchMedia("(prefers-reduced-motion: reduce)")?.matches);
}
