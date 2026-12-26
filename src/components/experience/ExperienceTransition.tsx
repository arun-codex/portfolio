"use client";

import { useEffect, useRef } from "react";
import { useExperienceModeContext } from "@/components/providers/ExperienceModeProvider";
import { useThemeContext } from "@/components/providers/ThemeProvider";
import { useMotionPreferences } from "@/hooks/useMotionPreferences";
import { createActivationPulseTimeline, gsap } from "@/lib/motion/timelines";
import { MOTION_DURATIONS_S } from "@/lib/motion/durations";
import { GSAP_EASINGS } from "@/lib/motion/easings";
import {
  getThemeRingBorderColor,
  getThemeTransitionGradient,
} from "@/lib/experience/theme-transitions";

/**
 * Theme-aware cinematic 3D Mode activation/deactivation sweep.
 * Strictly pointer-events-none, aria-hidden, and instant-cancelled on rapid toggle.
 */
export function ExperienceTransition() {
  const { transitionState } = useExperienceModeContext();
  const { theme } = useThemeContext();
  const { reducedMotion } = useMotionPreferences();
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const overlay = overlayRef.current;
    const ring = ringRef.current;
    if (!overlay || !ring || reducedMotion) return;

    gsap.killTweensOf([overlay, ring]);

    if (transitionState === "enabling") {
      const tl = createActivationPulseTimeline(overlay);
      if (theme === "cyberpunk") {
        gsap.fromTo(
          ring,
          { yPercent: -110, opacity: 0.75, scale: 1 },
          {
            yPercent: 420,
            opacity: 0,
            duration: MOTION_DURATIONS_S.activation * 0.7,
            ease: GSAP_EASINGS.outExpo,
          }
        );
      } else {
        gsap.fromTo(
          ring,
          { scale: 0.3, opacity: 0.68, yPercent: 0 },
          {
            scale: 2.35,
            opacity: 0,
            duration: MOTION_DURATIONS_S.activation * 0.8,
            ease: GSAP_EASINGS.cinematic,
          }
        );
      }
      return () => {
        tl?.kill();
        gsap.killTweensOf([overlay, ring]);
      };
    }

    if (transitionState === "disabling") {
      const tween = gsap.fromTo(
        overlay,
        { opacity: 0.3, scale: 1.02 },
        {
          opacity: 0,
          scale: 0.96,
          duration: MOTION_DURATIONS_S.deactivation,
          ease: GSAP_EASINGS.outExpo,
        }
      );
      return () => {
        tween.kill();
        gsap.killTweensOf(overlay);
      };
    }

    gsap.set([overlay, ring], { opacity: 0 });
  }, [reducedMotion, theme, transitionState]);

  if (reducedMotion) return null;

  const sweepGradient = getThemeTransitionGradient(theme);
  const ringColor = getThemeRingBorderColor(theme);

  return (
    <div
      aria-hidden="true"
      data-experience-transition-overlay={transitionState}
      data-experience-transition-theme={theme}
      className="pointer-events-none fixed inset-0 z-[45] overflow-hidden"
    >
      <div
        ref={overlayRef}
        className="absolute inset-0 opacity-0 will-change-transform"
        style={{ background: sweepGradient }}
      />
      {theme === "cyberpunk" ? (
        <div
          ref={ringRef}
          className="absolute inset-x-0 top-0 h-[3px] opacity-0 will-change-transform"
          style={{
            background: "linear-gradient(90deg, transparent, #00FF00, transparent)",
            boxShadow: "0 0 18px rgba(0, 255, 0, 0.75)",
          }}
        />
      ) : (
        <div
          ref={ringRef}
          className="absolute right-[4%] top-[-140px] h-[360px] w-[360px] rounded-full opacity-0 will-change-transform"
          style={{
            border: `1px solid ${ringColor}77`,
            boxShadow: `0 0 38px ${ringColor}33`,
          }}
        />
      )}
    </div>
  );
}
