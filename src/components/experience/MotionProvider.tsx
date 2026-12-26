"use client";

import type { ReactNode } from "react";
import { MotionConfig } from "motion/react";

/**
 * Global Motion provider ensuring reduced-motion accessibility across all
 * Motion components (including Classic and 3D Modes).
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
