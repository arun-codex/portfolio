import type { Skill, SkillCategory } from "@/data/skills";

export type SkillsFilter = "All Skills" | SkillCategory;

export type SkillsViewMode = "3d" | "grid";

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Quat {
  x: number;
  y: number;
  z: number;
  w: number;
}

export interface PositionedSkill {
  skill: Skill;
  id: string;
  basePosition: Vec3;
  index: number;
}

export interface ProjectedSkillNode {
  item: PositionedSkill;
  /** World-space rotated coordinates (unit sphere scale). */
  wx: number;
  wy: number;
  wz: number;
  /** Screen-space center coordinates in CSS pixels relative to sphere stage. */
  sx: number;
  sy: number;
  /** Perspective depth normalized roughly to [0, 1], where 1 is closest to viewer. */
  depth: number;
  /** Visual scale multiplier. */
  scale: number;
  /** Visual opacity multiplier. */
  opacity: number;
  /** Z-index for proper overlap sorting. */
  zIndex: number;
}

export interface SkillConnectionEdge {
  fromId: string;
  toId: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** Quadratic control point for subtle orbital arc curvature. */
  cx: number;
  cy: number;
  opacity: number;
  active: boolean;
}

export interface SkillCategoryStyle {
  accent: string;
  glow: string;
  ring: string;
  label: string;
}

export interface RelatedProjectMatch {
  projectId: string;
  title: string;
  category: string;
  reason: string;
  matchType: "exact" | "alias" | "explicit";
}

export interface SkillsExplorerDebugState {
  totalSkills: number;
  visibleSkills: number;
  activeFilter: SkillsFilter;
  viewMode: SkillsViewMode;
  selectedSkill: string | null;
  paused: boolean;
  reducedMotion: boolean;
  renderMode: "3d-projection" | "fallback";
}
