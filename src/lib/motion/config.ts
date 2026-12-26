/**
 * ARUNX 3D Mode 3.0 — Central Visual & Motion Config
 * Single source of truth for palette tokens, interaction limits, and feature flags.
 */

export const ARUNX_PALETTE = {
  bgDeep: "#080B10",
  bgSecondary: "#0B0F14",
  cardSurface: "#111827",
  violet: "#8B5CF6",
  lavender: "#A78BFA",
  cyan: "#22D3EE",
  blue: "#3B82F6",
  mint: "#5EEAD4",
  silver: "#CBD5E1",
  textPrimary: "#F1F5F9",
} as const;

export const INTERACTION_LIMITS_V3 = {
  /** Maximum magnetic pull for compact buttons (px) */
  magneticButtonMaxPx: 2,
  /** Maximum magnetic pull for hero/CTA buttons (px) */
  magneticCtaMaxPx: 6,
  /** Maximum perspective tilt angle for interactive cards (deg) */
  cardTiltMaxDeg: 4.5,
  /** Maximum perspective tilt angle for resume preview sheet (deg) */
  resumeTiltMaxDeg: 3.5,
  /** Maximum parallax translation for subtle section depth (px) */
  parallaxMaxPx: 14,
} as const;

export const MOTION_CLASS_NAMES = {
  modeRootAttr: "data-experience-mode",
  transitionRootAttr: "data-experience-transition",
  qualityRootAttr: "data-experience-quality",
} as const;
