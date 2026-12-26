/**
 * ARUNX 3D Mode 3.0 — Shared Easing Curves
 * Consistent, restrained curves across CSS, Motion, GSAP, and Anime.js.
 */

export const MOTION_EASINGS = {
  /** Primary Apple-like deceleration curve */
  outExpo: [0.22, 1, 0.36, 1] as const,
  /** Clean UI settle curve */
  outCubic: [0.33, 1, 0.68, 1] as const,
  /** Symmetric spatial transition curve */
  inOutQuart: [0.76, 0, 0.24, 1] as const,
  /** Restrained subtle overshoot for tactile detents */
  snappy: [0.2, 0.85, 0.25, 1] as const,
} as const;

export const CSS_EASINGS = {
  outExpo: "cubic-bezier(0.22, 1, 0.36, 1)",
  outCubic: "cubic-bezier(0.33, 1, 0.68, 1)",
  inOutQuart: "cubic-bezier(0.76, 0, 0.24, 1)",
  snappy: "cubic-bezier(0.2, 0.85, 0.25, 1)",
} as const;

export const GSAP_EASINGS = {
  outExpo: "power3.out",
  outQuart: "power4.out",
  inOutPower: "power2.inOut",
  cinematic: "expo.out",
} as const;

export const ANIME_EASINGS = {
  outExpo: "outExpo",
  outQuart: "outQuart",
  outCubic: "outCubic",
  inOutQuad: "inOutQuad",
} as const;
