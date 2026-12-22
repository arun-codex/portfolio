"use client";

import dynamic from "next/dynamic";
import { useCallback, useRef, useState, type ReactNode } from "react";
import { emitCyberRingEvent } from "../shared/interactionEvents";
import { INTERACTION_LIMITS } from "./constants";
import { CyberRingsFallback } from "./CyberRingsFallback";
import { SecurityScan } from "./SecurityScan";
import type { CyberRingVisualState } from "./types";
import { useCyberInteraction } from "./useCyberInteraction";
import { usePerformanceMode } from "./usePerformanceMode";

const CyberRingsCanvas = dynamic(
  () => import("./CyberRingsCanvas").then((m) => m.CyberRingsCanvas),
  { ssr: false }
);

interface CyberRingsProps {
  children: ReactNode;
  enabled: boolean;
  label: string;
}

export function CyberRings({ children, enabled, label }: CyberRingsProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const portraitRef = useRef<HTMLDivElement | null>(null);
  const photoParallaxRef = useRef<HTMLDivElement | null>(null);

  const [canvasReady, setCanvasReady] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [scanKey, setScanKey] = useState(0);
  const [pulseKey, setPulseKey] = useState(0);
  const [visualState, setVisualState] = useState<CyberRingVisualState>("idle");

  const perf = usePerformanceMode(containerRef);
  const shouldUseWebGL = enabled && perf.webglSupported && !perf.reducedMotion && !contextLost;

  const handleVisualStateChange = useCallback((next: CyberRingVisualState) => {
    setVisualState((prev) => {
      if (prev === "hover-scan" && next === "idle") {
        emitCyberRingEvent("scan-end");
      }
      return next;
    });
  }, []);

  const {
    interactionRef,
    handlePointerMove,
    handlePointerEnter,
    handlePointerLeave,
    triggerClickPulse,
  } = useCyberInteraction(perf.reducedMotion, handleVisualStateChange);

  const handleReady = useCallback(() => {
    setCanvasReady(true);
  }, []);

  const handleContextLost = useCallback(() => {
    setContextLost(true);
    setCanvasReady(false);
    setVisualState("fallback");
  }, []);

  const applyPhotoParallax = useCallback(
    (clientX: number, clientY: number) => {
      const target = photoParallaxRef.current;
      const box = portraitRef.current?.getBoundingClientRect();
      if (!target || !box || !perf.enablePointerParallax) return;
      const nx = Math.max(-1, Math.min(1, (clientX - (box.left + box.width / 2)) / (box.width / 2)));
      const ny = Math.max(-1, Math.min(1, (clientY - (box.top + box.height / 2)) / (box.height / 2)));
      const tx = (nx * INTERACTION_LIMITS.photoTranslatePx).toFixed(2);
      const ty = (ny * INTERACTION_LIMITS.photoTranslatePx).toFixed(2);
      target.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
    },
    [perf.enablePointerParallax]
  );

  const resetPhotoParallax = useCallback(() => {
    const target = photoParallaxRef.current;
    if (target) {
      target.style.transform = "translate3d(0px, 0px, 0)";
    }
  }, []);

  const getPortraitCoords = useCallback(() => {
    const r = portraitRef.current?.getBoundingClientRect();
    if (!r) return undefined;
    return {
      centerX: r.left + r.width / 2,
      centerY: r.top + r.height / 2,
      radius: r.width / 2,
    };
  }, []);

  const onPointerEnter = useCallback(() => {
    if (!enabled) return;
    const wasScanning = interactionRef.current.scanActive;
    handlePointerEnter();
    if (!perf.reducedMotion && !wasScanning && interactionRef.current.scanActive) {
      setScanKey((k) => k + 1);
      emitCyberRingEvent("hover-scan", getPortraitCoords());
    }
  }, [enabled, getPortraitCoords, handlePointerEnter, interactionRef, perf.reducedMotion]);

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      if (!enabled || e.pointerType !== "mouse") return;
      const rect = portraitRef.current?.getBoundingClientRect();
      if (!rect) return;
      handlePointerMove(e.clientX, e.clientY, rect);
      applyPhotoParallax(e.clientX, e.clientY);
    },
    [applyPhotoParallax, enabled, handlePointerMove]
  );

  const onPointerLeave = useCallback(() => {
    handlePointerLeave();
    resetPhotoParallax();
  }, [handlePointerLeave, resetPhotoParallax]);

  const onActivate = useCallback(() => {
    if (!enabled) return;
    const triggered = triggerClickPulse();
    if (triggered) {
      setPulseKey((k) => k + 1);
      emitCyberRingEvent("click-pulse", getPortraitCoords());
    }
  }, [enabled, getPortraitCoords, triggerClickPulse]);

  if (!enabled) {
    return <>{children}</>;
  }

  const effectiveState: CyberRingVisualState = perf.reducedMotion
    ? "reduced-motion"
    : !shouldUseWebGL
    ? "fallback"
    : visualState;

  const canvasPercent = Math.round(perf.canvasScale * 100);
  const canvasOffsetPercent = -Math.round(((perf.canvasScale - 1) / 2) * 100);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full select-none"
      data-cyber-rings="active"
      data-cyber-rings-state={effectiveState}
      data-cyber-rings-webgl={shouldUseWebGL && canvasReady ? "ready" : "fallback"}
      data-cyber-rings-tier={perf.tier}
    >
      {/* Ambient soft depth illumination behind photo & rings */}
      <div
        className="pointer-events-none absolute -inset-8 rounded-full opacity-55"
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(circle, rgba(139, 92, 246, 0.22) 0%, rgba(59, 130, 246, 0.12) 42%, transparent 72%)",
        }}
      />

      {/* Interactive portrait button (semantic keyboard-accessible control) */}
      <div
        ref={portraitRef}
        className="relative z-10 w-full h-full rounded-full"
        style={{
          boxShadow:
            "0 18px 46px rgba(0, 0, 0, 0.55), 0 0 32px rgba(139, 92, 246, 0.18), 0 0 58px rgba(34, 211, 238, 0.08)",
        }}
      >
        <div
          ref={photoParallaxRef}
          className="relative w-full h-full rounded-full transition-transform duration-300 ease-out will-change-transform"
        >
          {children}
          <SecurityScan
            scanKey={scanKey}
            pulseKey={pulseKey}
            reducedMotion={perf.reducedMotion}
          />
        </div>

        <button
          type="button"
          onClick={onActivate}
          onPointerEnter={onPointerEnter}
          onPointerMove={onPointerMove}
          onPointerLeave={onPointerLeave}
          aria-label={label}
          className="absolute inset-0 z-30 rounded-full cursor-pointer bg-transparent focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE] focus-visible:ring-offset-4 focus-visible:ring-offset-[#0B0F14]"
        />
      </div>

      {/* 3D Orbital Rings layer (strictly pointer-events-none, aria-hidden) */}
      <div
        className="pointer-events-none absolute z-20"
        aria-hidden="true"
        style={{
          width: `${canvasPercent}%`,
          height: `${canvasPercent}%`,
          left: `${canvasOffsetPercent}%`,
          top: `${canvasOffsetPercent}%`,
        }}
      >
        {/* Lightweight static SVG fallback (instant paint, reduced motion, or no-WebGL) */}
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{ opacity: shouldUseWebGL && canvasReady ? 0 : 1 }}
        >
          <CyberRingsFallback
            reducedMotion={perf.reducedMotion}
            staticMode={!shouldUseWebGL}
          />
        </div>

        {/* Real Three.js WebGL orbital rings */}
        {shouldUseWebGL && (
          <div
            className="absolute inset-0 transition-opacity duration-500"
            style={{ opacity: canvasReady ? 1 : 0 }}
          >
            <CyberRingsCanvas
              interactionRef={interactionRef}
              portraitRef={portraitRef}
              perf={perf}
              onReady={handleReady}
              onContextLost={handleContextLost}
              onVisualStateChange={handleVisualStateChange}
            />
          </div>
        )}
      </div>
    </div>
  );
}
