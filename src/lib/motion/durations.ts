/**
 * ARUNX 3D Mode 3.0 — Motion Durations (ms and seconds)
 * Consistent timing hierarchy for instant feedback through cinematic transitions.
 */

export const MOTION_DURATIONS_MS = {
  /** Instant feedback (press, toggle detent, focus) */
  instant: 100,
  /** Micro-interactions (hover, sheen, icon tilt) */
  micro: 200,
  /** UI transitions (menus, drawers, tab indicators, details) */
  ui: 350,
  /** Section entrances and scroll reveals */
  section: 620,
  /** 3D object assembly and orbital choreography */
  assembly: 1050,
  /** Full cinematic 3D Mode activation sequence */
  activation: 1250,
  /** Controlled 3D Mode deactivation sequence */
  deactivation: 600,
} as const;

export const MOTION_DURATIONS_S = {
  instant: MOTION_DURATIONS_MS.instant / 1000,
  micro: MOTION_DURATIONS_MS.micro / 1000,
  ui: MOTION_DURATIONS_MS.ui / 1000,
  section: MOTION_DURATIONS_MS.section / 1000,
  assembly: MOTION_DURATIONS_MS.assembly / 1000,
  activation: MOTION_DURATIONS_MS.activation / 1000,
  deactivation: MOTION_DURATIONS_MS.deactivation / 1000,
} as const;
