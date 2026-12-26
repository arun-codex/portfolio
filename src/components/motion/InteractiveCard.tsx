"use client";

import { useRef, useState, type ReactNode } from "react";
import { animated, useSpring } from "@react-spring/web";
import { useMotionPreferences } from "@/hooks/useMotionPreferences";
import { SPRING_CONFIGS } from "@/lib/motion/transitions";
import { INTERACTION_LIMITS_V3 } from "@/lib/motion/config";
import { cn } from "@/lib/utils";

interface InteractiveCardProps {
  children: ReactNode;
  enabled?: boolean;
  maxTiltDeg?: number;
  className?: string;
}

/**
 * React Spring perspective tilt card with restrained specular sheen layer.
 * Used selectively in 3D Mode (Certifications gallery, Resume preview sheet).
 */
export function InteractiveCard({
  children,
  enabled = true,
  maxTiltDeg = INTERACTION_LIMITS_V3.cardTiltMaxDeg,
  className,
}: InteractiveCardProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { reducedMotion, finePointerHover } = useMotionPreferences();
  const [glare, setGlare] = useState({ x: 50, y: 50, opacity: 0 });
  const active = enabled && !reducedMotion && finePointerHover;

  const [spring, api] = useSpring(() => ({
    rotateX: 0,
    rotateY: 0,
    config: SPRING_CONFIGS.tilt,
  }));

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!active || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width);
    const py = (e.clientY - rect.top) / Math.max(1, rect.height);
    const rotateY = (px - 0.5) * 2 * maxTiltDeg;
    const rotateX = -(py - 0.5) * 2 * maxTiltDeg;
    api.start({ rotateX, rotateY });
    setGlare({ x: px * 100, y: py * 100, opacity: 0.14 });
  };

  const handlePointerLeave = () => {
    if (!active) return;
    api.start({ rotateX: 0, rotateY: 0 });
    setGlare((prev) => ({ ...prev, opacity: 0 }));
  };

  if (!active) {
    return <div className={className}>{children}</div>;
  }

  return (
    <animated.div
      ref={ref}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={cn("relative will-change-transform", className)}
      style={{
        transform: spring.rotateX.to(
          (rx) =>
            `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${spring.rotateY.get().toFixed(2)}deg)`
        ),
        transformStyle: "preserve-3d",
      }}
    >
      {children}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
        style={{
          opacity: glare.opacity,
          background: `radial-gradient(280px circle at ${glare.x}% ${glare.y}%, rgba(167, 139, 250, 0.35), rgba(34, 211, 238, 0.15) 45%, transparent 72%)`,
        }}
      />
    </animated.div>
  );
}
