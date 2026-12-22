"use client";

import { useCallback, useRef } from "react";
import { INTERACTION_LIMITS } from "./constants";
import type { CyberInteractionState, CyberRingVisualState } from "./types";

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function easeOutCubic(t: number): number {
  const u = clamp(t, 0, 1);
  return 1 - (1 - u) * (1 - u) * (1 - u);
}

/**
 * Smooth bell curve for pulse animations: rises quickly to 1 and eases back to 0.
 */
export function pulseEnvelope(progress: number): number {
  const p = clamp(progress, 0, 1);
  if (p < 0.25) {
    return easeOutCubic(p / 0.25);
  }
  const decay = (p - 0.25) / 0.75;
  return 1 - decay * decay * (3 - 2 * decay);
}

export function createInitialInteractionState(): CyberInteractionState {
  return {
    targetPointerX: 0,
    targetPointerY: 0,
    currentPointerX: 0,
    currentPointerY: 0,
    isHovered: false,
    scanActive: false,
    scanElapsed: 0,
    scanCooldownUntil: 0,
    clickActive: false,
    clickElapsed: 0,
    introElapsed: 0,
  };
}

export function useCyberInteraction(
  reducedMotion: boolean,
  onVisualStateChange?: (state: CyberRingVisualState) => void
) {
  const interactionRef = useRef<CyberInteractionState>(createInitialInteractionState());

  const handlePointerMove = useCallback(
    (clientX: number, clientY: number, rect: DOMRect) => {
      if (reducedMotion || rect.width <= 0 || rect.height <= 0) return;
      const nx = ((clientX - (rect.left + rect.width / 2)) / (rect.width / 2)) * 0.9;
      const ny = ((clientY - (rect.top + rect.height / 2)) / (rect.height / 2)) * 0.9;
      interactionRef.current.targetPointerX = clamp(nx, -1, 1);
      interactionRef.current.targetPointerY = clamp(ny, -1, 1);
    },
    [reducedMotion]
  );

  const handlePointerEnter = useCallback(() => {
    const s = interactionRef.current;
    s.isHovered = true;
    if (reducedMotion) return;

    const nowSec = performance.now() / 1000;
    if (!s.scanActive && nowSec >= s.scanCooldownUntil) {
      s.scanActive = true;
      s.scanElapsed = 0;
      s.scanCooldownUntil = nowSec + INTERACTION_LIMITS.scanDurationSec + INTERACTION_LIMITS.scanCooldownSec;
      if (!s.clickActive) {
        onVisualStateChange?.("hover-scan");
      }
    }
  }, [onVisualStateChange, reducedMotion]);

  const handlePointerLeave = useCallback(() => {
    const s = interactionRef.current;
    s.isHovered = false;
    s.targetPointerX = 0;
    s.targetPointerY = 0;
  }, []);

  const triggerClickPulse = useCallback(() => {
    const s = interactionRef.current;
    if (reducedMotion || s.clickActive) return false;
    s.clickActive = true;
    s.clickElapsed = 0;
    onVisualStateChange?.("click-pulse");
    return true;
  }, [onVisualStateChange, reducedMotion]);

  return {
    interactionRef,
    handlePointerMove,
    handlePointerEnter,
    handlePointerLeave,
    triggerClickPulse,
  };
}
