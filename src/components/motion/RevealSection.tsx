"use client";

import { useRef, type ReactNode } from "react";
import { useGSAP } from "@gsap/react";
import { useExperienceMode } from "@/hooks/useExperienceMode";
import { useMotionPreferences } from "@/hooks/useMotionPreferences";
import { ensureGsapPlugins, gsap } from "@/lib/motion/timelines";
import { MOTION_DURATIONS_S } from "@/lib/motion/durations";
import { GSAP_EASINGS } from "@/lib/motion/easings";

interface RevealSectionProps {
  children: ReactNode;
  className?: string;
  yOffset?: number;
  delay?: number;
}

/**
 * GSAP ScrollTrigger reveal active strictly in 3D Mode with reduced-motion OFF.
 * In Classic Mode renders immediately with zero animation overhead.
 */
export function RevealSection({
  children,
  className,
  yOffset = 22,
  delay = 0,
}: RevealSectionProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { is3DActive } = useExperienceMode();
  const { reducedMotion } = useMotionPreferences();

  useGSAP(
    () => {
      if (!is3DActive || reducedMotion || !ref.current) return;
      ensureGsapPlugins();

      gsap.fromTo(
        ref.current,
        { opacity: 0.92, y: yOffset },
        {
          opacity: 1,
          y: 0,
          delay,
          duration: MOTION_DURATIONS_S.section,
          ease: GSAP_EASINGS.outExpo,
          clearProps: "transform",
          scrollTrigger: {
            trigger: ref.current,
            start: "top 88%",
            once: true,
          },
        }
      );
    },
    { scope: ref, dependencies: [is3DActive, reducedMotion, yOffset, delay] }
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
