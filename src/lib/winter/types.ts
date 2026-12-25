export type WinterThemeId =
  | "dark"
  | "light"
  | "cyberpunk"
  | "terminal"
  | "colobus"
  | "liquid-glass";

export type WinterQualityTier = "desktop" | "tablet" | "mobile";

export type SnowballRole = "loose" | "base" | "middle" | "head";

export interface WinterPalette {
  flakeCore: string;
  flakeAlt: string;
  snowHighlight: string;
  snowBody: string;
  snowShadow: string;
  snowOutline: string | null;
  ballHighlight: string;
  ballMid: string;
  ballShadow: string;
  ballOutline: string | null;
  contactShadow: string;
  frostRim: string;
  isLight: boolean;
}

export interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  speedX: number;
  opacity: number;
  swayOffset: number;
  swayFreq: number;
  layer: 0 | 1 | 2;
  active: boolean;
}

export interface SnowSurfaceRect {
  id: string;
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
  borderRadius: number;
  isBottomBank: boolean;
  visible: boolean;
}

export interface SnowSurfaceState {
  id: string;
  width: number;
  columnWidth: number;
  cols: number;
  heights: Float32Array;
  maxDepth: number;
  isBottomBank: boolean;
  borderRadius: number;
}

export interface PointerSample {
  x: number;
  y: number;
  timeMs: number;
}

export interface Snowball {
  id: string;
  x: number; // viewport X (relative to surface left when resting on a card)
  y: number; // viewport Y (relative to surface top when resting on a card)
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  radius: number;
  mass: number;
  rotation: number;
  dragging: boolean;
  collecting: boolean;
  resting: boolean;
  surfaceId: string | null;
  localOffsetX: number; // offset from surface.left when resting on a DOM card
  localOffsetY: number; // vertical offset above surface.top (usually -radius + sink)
  snowmanId: string | null;
  role: SnowballRole;
  grainSeed: number;
}

export interface Snowman {
  id: string;
  surfaceId: string | null;
  ballIds: string[]; // ordered bottom-to-top: [base, head] or [base, middle, head]
  scarfColor: string;
  seed: number;
  wobbleAngle: number;
  wobbleVel: number;
  headTilt: number;
  headTiltTarget: number;
  lookX: number;
  lookY: number;
  blinkTimer: number;
  blinkProgress: number; // 0 open, 1 closed
  waveTimer: number; // > 0 when waving gently after click
  settleTimer: number; // brief settling animation on creation
  scaleY: number;
  faceReveal: number; // 0..1 smooth reveal on formation
  lastClickTimeMs: number;
}

export interface PowderParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  active: boolean;
}

export interface SnowChunk {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  mass: number;
  rotation: number;
  rotVel: number;
  life: number;
  maxLife: number;
  active: boolean;
}

export type ActiveDragKind =
  | "none"
  | "collect"
  | "snowball"
  | "snowman-move"
  | "snowman-head"
  | "brush";

export interface ActiveDragState {
  kind: ActiveDragKind;
  pointerId: number;
  targetId: string | null;
  surfaceId: string | null;
  grabOffsetX: number;
  grabOffsetY: number;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  movedDistance: number;
  collectedMass: number;
  samples: PointerSample[];
  isTouch: boolean;
}

export interface WinterEngineSnapshot {
  flakeCount: number;
  surfaceCount: number;
  snowballCount: number;
  snowmanCount: number;
  activePowder: number;
  activeChunks: number;
  meltProgress: number;
  totalBottomSnow: number;
}

export interface WinterEngineOptions {
  seed?: number;
  reducedMotion?: boolean;
  is3DActive?: boolean;
  theme?: WinterThemeId;
}
