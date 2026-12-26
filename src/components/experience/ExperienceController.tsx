"use client";

import type { ReactNode } from "react";
import { AdaptiveQualityProvider } from "./AdaptiveQualityProvider";
import { MotionProvider } from "./MotionProvider";
import { SmoothScrollProvider } from "./SmoothScrollProvider";
import { ExperienceTransition } from "./ExperienceTransition";

/**
 * Orchestrates ARUNX 3D Mode 3.0 systems without impacting Classic Mode.
 */
export function ExperienceController({ children }: { children: ReactNode }) {
  return (
    <MotionProvider>
      <AdaptiveQualityProvider>
        <SmoothScrollProvider />
        <ExperienceTransition />
        {children}
      </AdaptiveQualityProvider>
    </MotionProvider>
  );
}
