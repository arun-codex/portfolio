export type PerformanceTier = "desktop" | "laptop" | "tablet" | "mobile";

export type CyberRingVisualState =
  | "idle"
  | "hover-scan"
  | "click-pulse"
  | "reduced-motion"
  | "fallback";

export interface RingConfig {
  id: "inner" | "middle" | "outer";
  radius: number;
  tube: number;
  rotationPeriodSec: number;
  direction: 1 | -1;
  tiltXDeg: number;
  tiltYDeg: number;
  tiltZDeg: number;
  primaryColor: string;
  secondaryColor: string;
  opacity: number;
  emissiveIntensity: number;
  expansionScale: number;
  introDelaySec: number;
}

export interface PacketConfig {
  ringId: "inner" | "middle" | "outer";
  angle: number;
  speed: number;
  color: string;
  size: number;
  trailSegments: number;
}

export interface CyberInteractionState {
  /** Normalized cursor offset in [-1, 1] relative to portrait center. */
  targetPointerX: number;
  targetPointerY: number;
  /** Damped cursor offset in [-1, 1]. */
  currentPointerX: number;
  currentPointerY: number;
  /** True while cursor is inside the interactive portrait area. */
  isHovered: boolean;
  /** Security scan animation state (triggered on hover with cooldown). */
  scanActive: boolean;
  scanElapsed: number;
  scanCooldownUntil: number;
  /** Click / tap orbital expansion state. */
  clickActive: boolean;
  clickElapsed: number;
  /** Seconds elapsed since the hero cyber rings mounted/entered view. */
  introElapsed: number;
}

export interface PerformanceSettings {
  tier: PerformanceTier;
  dprCap: number;
  packetCount: number;
  canvasScale: number;
  ringRadii: readonly [number, number, number];
  tiltScale: number;
  radialSegments: number;
  tubularSegments: number;
  enablePointerParallax: boolean;
  enableDetailTicks: boolean;
  reducedMotion: boolean;
  webglSupported: boolean;
  isInViewport: boolean;
  isPageVisible: boolean;
}
