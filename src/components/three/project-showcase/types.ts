import type { AdaptiveQualityLevel, ViewportTier } from "../shared/performance";

export type ShowcaseViewMode = "3d" | "grid";

export interface ShowcaseStats {
  quality: AdaptiveQualityLevel;
  tier: ViewportTier;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  isOpeningDone: boolean;
}

export interface ShowcasePerformanceState {
  tier: ViewportTier;
  quality: AdaptiveQualityLevel;
  reducedMotion: boolean;
  webglSupported: boolean;
  isInViewport: boolean;
  isPageVisible: boolean;
  lowPower: boolean;
  ready: boolean;
}

export interface LaptopOrientationLimits {
  maxYawRad: number;
  minPitchRad: number;
  maxPitchRad: number;
  hoverYawRad: number;
  hoverPitchRad: number;
}
