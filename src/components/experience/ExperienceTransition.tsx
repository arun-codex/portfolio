"use client";

import { useEffect, useRef } from "react";
import { useExperienceModeContext } from "@/components/providers/ExperienceModeProvider";
import { useMotionPreferences } from "@/hooks/useMotionPreferences";
import { createActivationPulseTimeline } from "@/lib/motion/timelines";
import { gsap } from "@/lib/motion/timelines";
import { MOTION_DURATIONS_S } from "@/lib/motion/durations";
import { GSAP_EASINGS } from "@/lib/motion/easings";

/**
 * Cinematic 3D Mode activation/deactivation atmospheric sweep.
 * Strictly pointer-events-none, aria-hidden, and instant-cancelled on rapid toggle.
 */
export function ExperienceTransition() {
  const { transitionState } = useExperienceModeContext();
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
      gsap.fromTo(
        ring,
        { scale: 0.3, opacity: 0.72 },
        {
          scale: 2.4,
          opacity: 0,
          duration: MOTION_DURATIONS_S.activation * 0.85,
          ease: GSAP_EASINGS.cinematic,
        }
      );
      return () => {
        tl?.kill();
        gsap.killTweensOf([overlay, ring]);
      };
    }

    if (transitionState === "disabling") {
      const tween = gsap.fromTo(
        overlay,
        { opacity: 0.35, scale: 1.02 },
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
  }, [reducedMotion, transitionState]);

  if (reducedMotion) return null;

  return (
    <div
      aria-hidden="true"
      data-experience-transition-overlay={transitionState}
      className="pointer-events-none fixed inset-0 z-[45] overflow-hidden"
    >
      {/* Ambient violet/cyan radial sweep emanating from top-right 3D Mode button */}
      <div
        ref={overlayRef}
        className="absolute inset-0 opacity-0 will-change-transform"
        style={{
          background:
            "radial-gradient(circle at 86% 4%, rgba(139, 92, 246, 0.24) 0%, rgba(34, 211, 238, 0.14) 24%, rgba(11, 15, 20, 0) 62%)",
        }}
      />
      {/* Precision activation wave ring */}
      <div
        ref={ringRef}
        className="absolute right-[4%] top-[-140px] h-[360px] w-[360px] rounded-full opacity-0 will-change-transform"
        style={{
          border: "1px solid rgba(103, 232, 249, 0.45)",
          boxShadow: "0 0 42px rgba(139, 92, 246, 0.28), inset 0 0 28px rgba(34, 211, 238, 0.18)",
        }}
      />
    </div>
  );
}
