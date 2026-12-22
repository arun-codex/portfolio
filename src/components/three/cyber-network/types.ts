import type { AdaptiveQualityLevel, ViewportTier } from "../shared/performance";

export type NetworkLayer = "distant" | "primary" | "foreground";

export type NetworkVisualState =
  | "idle"
  | "hover-sync"
  | "ripple"
  | "pulse-sync"
  | "reduced-motion"
  | "fallback";

export interface NetworkNode {
  index: number;
  layer: NetworkLayer;
  x: number;
  y: number;
  z: number;
  baseX: number;
  baseY: number;
  vx: number;
  vy: number;
  vz: number;
  phase: number;
  driftFreq: number;
  size: number;
  baseOpacity: number;
  connectionRadius: number;
  colorR: number;
  colorG: number;
  colorB: number;
  /** Dynamic activity boost (0..1+) from packets, cursor, ripples, or Phase 1 sync. */
  activity: number;
  /** Temporary cursor displacement (damped, never permanent). */
  offsetX: number;
  offsetY: number;
}

export interface NetworkConnection {
  a: number;
  b: number;
  opacity: number;
  targetOpacity: number;
  distance: number;
  highlight: number;
}

export interface NetworkPacket {
  active: boolean;
  sourceIdx: number;
  targetIdx: number;
  progress: number;
  speed: number;
  colorR: number;
  colorG: number;
  colorB: number;
  hopsRemaining: number;
  fade: number;
}

export interface NetworkRipple {
  originNodeIdx: number;
  startedAt: number;
  durationSec: number;
  maxHops: number;
  /** Map from node index -> hop distance (0..maxHops). */
  hopMap: Map<number, number>;
  /** Color tint intensity (1 = cyan/blue, 0.85 = purple sync pulse). */
  isSyncPulse: boolean;
}

export interface ScreenExclusionZone {
  centerX: number;
  centerY: number;
  radiusX: number;
  radiusY: number;
  /** Minimum opacity multiplier inside center (e.g. 0.15 behind text, 0.08 behind portrait). */
  attenuation: number;
}

export interface QualityBudget {
  nodeCount: number;
  maxConnectionsPerNode: number;
  packetCount: number;
  dprCap: number;
  connectionRadius: number;
  maxTempCursorLinks: number;
  cursorRadiusPx: number;
  enablePointerParallax: boolean;
}

export interface NetworkStats {
  quality: AdaptiveQualityLevel;
  tier: ViewportTier;
  nodeCount: number;
  connectionCount: number;
  activePacketCount: number;
  drawCalls: number;
  geometries: number;
  textures: number;
  ripplesActive: number;
}

export interface NetworkPerformanceState {
  tier: ViewportTier;
  quality: AdaptiveQualityLevel;
  reducedMotion: boolean;
  webglSupported: boolean;
  isPageVisible: boolean;
  lowPower: boolean;
}
