import type { SkillCategory } from "@/data/skills";
import type { SkillCategoryStyle, SkillsFilter } from "./types";

export const ALL_SKILLS_FILTER: SkillsFilter = "All Skills";

export const CATEGORY_STYLES: Record<SkillCategory, SkillCategoryStyle> = {
  Cybersecurity: {
    accent: "#22D3EE",
    glow: "rgba(34, 211, 238, 0.24)",
    ring: "rgba(34, 211, 238, 0.45)",
    label: "Cybersecurity",
  },
  "Systems & Networking": {
    accent: "#38BDF8",
    glow: "rgba(56, 189, 248, 0.22)",
    ring: "rgba(56, 189, 248, 0.42)",
    label: "Systems & Networking",
  },
  Programming: {
    accent: "#A78BFA",
    glow: "rgba(167, 139, 250, 0.24)",
    ring: "rgba(167, 139, 250, 0.46)",
    label: "Programming",
  },
  "Web Development": {
    accent: "#8B5CF6",
    glow: "rgba(139, 92, 246, 0.24)",
    ring: "rgba(139, 92, 246, 0.46)",
    label: "Web Development",
  },
  Tools: {
    accent: "#CBD5E1",
    glow: "rgba(203, 213, 225, 0.16)",
    ring: "rgba(203, 213, 225, 0.34)",
    label: "Tools",
  },
};

export const SPHERE_PHYSICS = {
  /** Subtle ambient angular velocity (radians/sec) when idle. */
  autoRotateY: 0.14,
  autoRotateX: 0.025,
  /** Drag sensitivity (radians per CSS pixel). */
  dragSensitivity: 0.0068,
  /** Exponential damping factor per second for post-drag inertia. */
  inertiaDamping: 3.4,
  /** Minimum angular speed below which inertia snaps to zero (rad/s). */
  inertiaEpsilon: 0.003,
  /** Maximum angular speed cap to keep movement calm (rad/s). */
  maxAngularVelocity: 2.2,
  /** Pointer distance squared threshold to distinguish drag vs click (px^2). */
  clickDragThresholdSq: 36,
  /** Slerp speed when smoothly focusing a selected skill node (1/sec). */
  focusSlerpSpeed: 5.5,
  /** Perspective camera distance in unit-sphere radii. */
  cameraDistance: 3.4,
  /** Maximum number of subtle relationship edges rendered at once. */
  maxEdges: 32,
  /** Nearest-neighbor count per node for sphere mesh continuity. */
  neighborsPerNode: 2,
} as const;

export const SPHERE_SIZE = {
  desktopRadiusRatio: 0.39,
  tabletRadiusRatio: 0.37,
  mobileRadiusRatio: 0.36,
  minRadius: 112,
  maxRadius: 205,
} as const;

export const DEFAULT_ORIENTATION = {
  /** Slight tilt so the upper hemisphere reads with depth immediately. */
  pitchRad: -0.22,
  yawRad: 0.35,
} as const;

export const SPHERE_STORAGE_KEY_VERSION = "phase5-v1";
