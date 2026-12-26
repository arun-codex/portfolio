"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import { useExperienceMode } from "@/hooks/useExperienceMode";
import { useMotionPreferences } from "@/hooks/useMotionPreferences";
import { ensureGsapPlugins, gsap } from "@/lib/motion/timelines";
import { GSAP_EASINGS } from "@/lib/motion/easings";

interface AnimatedHeadingProps {
  text: string;
  as?: "h1" | "h2" | "h3" | "span";
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Accessible mask-reveal heading inspired by React Bits SplitText.
 * Keeps real DOM text intact and selectable for SEO and screen readers.
 */
export function AnimatedHeading({
  text,
  as: Tag = "h2",
  className,
  style,
}: AnimatedHeadingProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLSpanElement | null>(null);
  const { is3DActive } = useExperienceMode();
  const { reducedMotion } = useMotionPreferences();

  useGSAP(
    () => {
      if (!is3DActive || reducedMotion || !innerRef.current || !containerRef.current) return;
      ensureGsapPlugins();

      gsap.fromTo(
        innerRef.current,
        { yPercent: 28, opacity: 0.7 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.65,
          ease: GSAP_EASINGS.outExpo,
          clearProps: "transform",
          scrollTrigger: {
            trigger: containerRef.current,
            start: "top 92%",
            once: true,
          },
        }
      );
    },
    { scope: containerRef, dependencies: [is3DActive, reducedMotion] }
  );

  return (
    <div ref={containerRef} className="overflow-hidden">
      <Tag className={className} style={style}>
        <span ref={innerRef} className="inline-block">
          {text}
        </span>
      </Tag>
    </div>
  );
}
