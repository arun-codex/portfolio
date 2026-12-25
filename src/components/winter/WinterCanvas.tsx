"use client";

import { useEffect, useRef } from "react";
import { getActiveWinterThemeId } from "@/lib/winter/config";
import { WinterEngine } from "@/lib/winter/engine";
import { prefersReducedMotionNow } from "@/lib/winter/performance";

interface WinterCanvasProps {
  active: boolean;
  onMeltComplete: () => void;
}

export function WinterCanvas({ active, onMeltComplete }: WinterCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<WinterEngine | null>(null);
  const onMeltCompleteRef = useRef(onMeltComplete);

  useEffect(() => {
    onMeltCompleteRef.current = onMeltComplete;
  }, [onMeltComplete]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new WinterEngine(canvas, {
      reducedMotion: prefersReducedMotionNow(),
      is3DActive: document.documentElement.dataset.experienceMode === "3d",
      theme: getActiveWinterThemeId(),
    });
    engineRef.current = engine;
    engine.start();

    // React cleanly to live theme class changes & Classic/3D mode changes without polling
    const rootObserver = new MutationObserver(() => {
      engine.setTheme(getActiveWinterThemeId());
      engine.set3DActive(document.documentElement.dataset.experienceMode === "3d");
    });
    rootObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-experience-mode"],
    });

    const motionQuery =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;
    const onMotionChange = (e: MediaQueryListEvent) => {
      engine.setReducedMotion(e.matches);
    };
    motionQuery?.addEventListener?.("change", onMotionChange);

    return () => {
      rootObserver.disconnect();
      motionQuery?.removeEventListener?.("change", onMotionChange);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (active) {
      engine.cancelMelt();
    } else {
      engine.beginMelt(() => onMeltCompleteRef.current());
    }
  }, [active]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-winter-canvas="true"
      className="pointer-events-none fixed inset-0 z-[30] h-full w-full"
    />
  );
}
