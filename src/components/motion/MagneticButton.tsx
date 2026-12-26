"use client";

import { useRef, type ReactNode } from "react";
import { animated, useSpring } from "@react-spring/web";
import { useMotionPreferences } from "@/hooks/useMotionPreferences";
import { SPRING_CONFIGS } from "@/lib/motion/transitions";
import { INTERACTION_LIMITS_V3 } from "@/lib/motion/config";

interface MagneticButtonProps {
  children: ReactNode;
  enabled?: boolean;
  maxPx?: number;
  className?: string;
}

/**
 * React Spring magnetic wrapper. Controls only its own wrapper transform so
 * inner buttons remain free to use CSS hover/press transitions without conflict.
 */
export function MagneticButton({
  children,
  enabled = true,
  maxPx = INTERACTION_LIMITS_V3.magneticButtonMaxPx,
  className,
}: MagneticButtonProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const { reducedMotion, finePointerHover } = useMotionPreferences();
  const active = enabled && !reducedMotion && finePointerHover;

  const [style, api] = useSpring(() => ({
    x: 0,
    y: 0,
    config: SPRING_CONFIGS.magnetic,
  }));

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!active || !wrapperRef.current) return;
    const rect = wrapperRef.current.getBoundingClientRect();
    const nx = (e.clientX - (rect.left + rect.width / 2)) / Math.max(1, rect.width / 2);
    const ny = (e.clientY - (rect.top + rect.height / 2)) / Math.max(1, rect.height / 2);
    api.start({
      x: Math.max(-maxPx, Math.min(maxPx, nx * maxPx)),
      y: Math.max(-maxPx, Math.min(maxPx, ny * maxPx)),
    });
  };

  const handlePointerLeave = () => {
    if (!active) return;
    api.start({ x: 0, y: 0 });
  };

  if (!active) {
    return <div className={className}>{children}</div>;
  }

  return (
    <animated.div
      ref={wrapperRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        x: style.x,
        y: style.y,
        willChange: "transform",
      }}
      className={className}
    >
      {children}
    </animated.div>
  );
}
