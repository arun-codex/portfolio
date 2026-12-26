"use client";

import { useAdaptiveQualityContext } from "@/components/experience/AdaptiveQualityProvider";
import { QUALITY_PROFILES, type QualityProfile, type QualityTier } from "@/lib/motion/performance";

export function useAdaptiveQuality(): {
  tier: QualityTier;
  profile: QualityProfile;
  reportFrameDelta: (dtSeconds: number) => void;
  setManualTier: (tier: QualityTier | null) => void;
} {
  const ctx = useAdaptiveQualityContext();
  return {
    tier: ctx.tier,
    profile: QUALITY_PROFILES[ctx.tier],
    reportFrameDelta: ctx.reportFrameDelta,
    setManualTier: ctx.setManualTier,
  };
}
