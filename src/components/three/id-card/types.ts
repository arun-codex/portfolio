import type { AdaptiveQualityLevel, ViewportTier } from "../shared/performance";

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface VerletNode {
  x: number;
  y: number;
  z: number;
  oldX: number;
  oldY: number;
  oldZ: number;
  pinned: boolean;
}

export interface PointerSample {
  x: number;
  y: number;
  timeSec: number;
}

export interface ViewportBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface CardPhysicsConfig {
  strapSegments: number;
  segmentLength: number;
  anchor: Vec3;
  gravity: number;
  linearDamping: number;
  angularDamping: number;
  fixedDt: number;
  maxSubsteps: number;
  constraintIterations: number;
  cardMass: number;
  pivotToCenter: number;
  maxDragRadius: number;
  maxSpeed: number;
  maxAngularVelocity: number;
  flipDurationSec: number;
  sleepLinearThreshold: number;
  sleepAngularThreshold: number;
  sleepFramesRequired: number;
}

export interface CardPhysicsSnapshot {
  cardPos: Vec3;
  clipPos: Vec3;
  tiltZ: number;
  tiltX: number;
  flipAngle: number;
  isFlipped: boolean;
  isSleeping: boolean;
  strapPoints: readonly Vec3[];
  strapStretchRatio: number;
  isDragging: boolean;
}

export interface CardStats {
  quality: AdaptiveQualityLevel;
  tier: ViewportTier;
  drawCalls: number;
  geometries: number;
  textures: number;
  isSleeping: boolean;
  isFlipped: boolean;
}

export interface CardPerformanceState {
  tier: ViewportTier;
  quality: AdaptiveQualityLevel;
  reducedMotion: boolean;
  webglSupported: boolean;
  isInViewport: boolean;
  isPageVisible: boolean;
  lowPower: boolean;
  ready: boolean;
}
