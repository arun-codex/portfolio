/**
 * ARUNX 3D Mode 3.0 — Shared Motion & React Spring Presets
 */
import type { Transition } from "motion/react";
import { MOTION_DURATIONS_S } from "./durations";
import { MOTION_EASINGS } from "./easings";

export const UI_TRANSITION: Transition = {
  duration: MOTION_DURATIONS_S.ui,
  ease: MOTION_EASINGS.outExpo,
};

export const MICRO_TRANSITION: Transition = {
  duration: MOTION_DURATIONS_S.micro,
  ease: MOTION_EASINGS.outCubic,
};

export const SECTION_TRANSITION: Transition = {
  duration: MOTION_DURATIONS_S.section,
  ease: MOTION_EASINGS.outExpo,
};

export const SPRING_CONFIGS = {
  /** Crisp magnetic pull & release for buttons */
  magnetic: { mass: 0.7, tension: 320, friction: 24 },
  /** Smooth restrained tilt for credential cards & resume sheet */
  tilt: { mass: 1, tension: 210, friction: 26 },
  /** Responsive cursor tracking dot */
  cursorDot: { mass: 0.15, tension: 650, friction: 36 },
  /** Trailing outer tracking ring with subtle lag */
  cursorRing: { mass: 0.45, tension: 260, friction: 26 },
} as const;
