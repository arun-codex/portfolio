"use client";

import { useEffect, useState } from "react";
import { animated, useSpring } from "@react-spring/web";
import { useMotionPreferences } from "@/hooks/useMotionPreferences";
import { useAdaptiveQuality } from "@/hooks/useAdaptiveQuality";
import { SPRING_CONFIGS } from "@/lib/motion/transitions";

interface CyberCursorProps {
  enabled: boolean;
}

/**
 * Refined cybersecurity-inspired interactive cursor for desktop 3D Mode (Arun Dark).
 * Never hides the native cursor and always preserves native behavior over inputs,
 * textareas, contenteditables, terminals, and reduced-motion / touch environments.
 */
export function CyberCursor({ enabled }: CyberCursorProps) {
  const { reducedMotion, finePointerHover, isTouchPrimary, mounted } =
    useMotionPreferences();
  const { profile } = useAdaptiveQuality();
  const [visible, setVisible] = useState(false);
  const [hoverInteractive, setHoverInteractive] = useState(false);
  const [pressed, setPressed] = useState(false);

  const active =
    mounted &&
    enabled &&
    !reducedMotion &&
    !isTouchPrimary &&
    finePointerHover &&
    profile.enableCursorEffects;

  const [dotSpring, dotApi] = useSpring(() => ({
    x: -100,
    y: -100,
    config: SPRING_CONFIGS.cursorDot,
  }));

  const [ringSpring, ringApi] = useSpring(() => ({
    x: -100,
    y: -100,
    scale: 1,
    config: SPRING_CONFIGS.cursorRing,
  }));

  useEffect(() => {
    if (!active) return;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const target = e.target as HTMLElement | null;
      const isTextField = Boolean(
        target?.closest("input, textarea, select, [contenteditable='true'], .xterm")
      );
      if (isTextField) {
        setVisible(false);
        return;
      }

      const isInteractive = Boolean(
        target?.closest("a, button, [role='button'], [data-cursor-interactive]")
      );
      setHoverInteractive(isInteractive);
      setVisible(true);

      dotApi.start({ x: e.clientX, y: e.clientY });
      ringApi.start({
        x: e.clientX,
        y: e.clientY,
        scale: pressed ? 0.8 : isInteractive ? 1.45 : 1,
      });
    };

    const onDown = () => {
      setPressed(true);
      ringApi.start({ scale: 0.78 });
    };
    const onUp = () => {
      setPressed(false);
      ringApi.start({ scale: hoverInteractive ? 1.45 : 1 });
    };
    const onLeave = () => setVisible(false);

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    document.addEventListener("mouseleave", onLeave);

    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, [active, dotApi, hoverInteractive, pressed, ringApi]);

  if (!active) return null;

  return (
    <div
      aria-hidden="true"
      data-cyber-cursor
      className="pointer-events-none fixed inset-0 z-[9998] overflow-hidden"
      style={{ opacity: visible ? 1 : 0, transition: "opacity 180ms ease" }}
    >
      <animated.div
        className="fixed left-0 top-0 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          x: dotSpring.x,
          y: dotSpring.y,
          background: hoverInteractive ? "#22D3EE" : "#A78BFA",
          boxShadow: hoverInteractive
            ? "0 0 10px rgba(34, 211, 238, 0.85)"
            : "0 0 8px rgba(139, 92, 246, 0.75)",
          willChange: "transform",
        }}
      />
      <animated.div
        className="fixed left-0 top-0 h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          x: ringSpring.x,
          y: ringSpring.y,
          scale: ringSpring.scale,
          border: hoverInteractive
            ? "1px solid rgba(34, 211, 238, 0.65)"
            : "1px solid rgba(167, 139, 250, 0.42)",
          background: hoverInteractive
            ? "rgba(34, 211, 238, 0.06)"
            : "transparent",
          willChange: "transform",
        }}
      />
    </div>
  );
}
