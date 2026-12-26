"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { CardControls } from "./CardControls";
import type { CyberIdCardCanvasHandle } from "./CyberIdCardCanvas";
import { CyberIdCardFallback } from "./CyberIdCardFallback";
import type { CardStats } from "./types";
import { useCardPerformance } from "./useCardPerformance";

const CyberIdCardCanvas = dynamic(
  () => import("./CyberIdCardCanvas").then((m) => m.CyberIdCardCanvas),
  { ssr: false }
);

interface CyberIdCardProps {
  enabled: boolean;
}

export function CyberIdCard({ enabled }: CyberIdCardProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const placeholderRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<CyberIdCardCanvasHandle | null>(null);

  const perf = useCardPerformance(containerRef);
  const [canvasReady, setCanvasReady] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [hasActivated, setHasActivated] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [stats, setStats] = useState<CardStats | null>(null);

  // Mount once scrolled near About; stay suspended offscreen rather than recreating WebGL on every scroll.
  useEffect(() => {
    if (!perf.isInViewport || hasActivated) return;
    const raf = requestAnimationFrame(() => setHasActivated(true));
    return () => cancelAnimationFrame(raf);
  }, [hasActivated, perf.isInViewport]);

  const handleReady = useCallback((initialStats: CardStats) => {
    setStats(initialStats);
    setCanvasReady(true);
  }, []);

  const handleStats = useCallback((next: CardStats) => {
    setStats(next);
  }, []);

  const handleContextLost = useCallback(() => {
    setContextLost(true);
    setCanvasReady(false);
  }, []);

  const handleFlip = useCallback(() => {
    if (canvasRef.current) {
      canvasRef.current.flip();
    } else {
      setIsFlipped((prev) => !prev);
    }
  }, []);

  const handleReset = useCallback(() => {
    if (canvasRef.current) {
      canvasRef.current.reset();
    } else {
      setIsFlipped(false);
    }
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        canvasRef.current?.nudge(-2.6, 0);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        canvasRef.current?.nudge(2.6, 0);
      } else if (e.key === "Escape") {
        canvasRef.current?.reset();
      }
    },
    []
  );

  if (!enabled) {
    return null;
  }

  const shouldUseWebGL =
    perf.ready &&
    (hasActivated || perf.isInViewport) &&
    perf.webglSupported &&
    !perf.reducedMotion &&
    perf.quality !== "static" &&
    !contextLost;

  const showWebGL = perf.webglSupported && !perf.reducedMotion && !contextLost && canvasReady;

  const modeAttr = perf.reducedMotion
    ? "reduced-motion"
    : !perf.webglSupported || contextLost
    ? "fallback"
    : isDragging
    ? "dragging"
    : stats?.isSleeping
    ? "sleeping"
    : "active";

  return (
    <div
      ref={containerRef}
      onKeyDown={handleKeyDown}
      className="relative flex flex-col items-center w-full"
      data-cyber-id-card="active"
      data-cyber-id-card-state={modeAttr}
      data-cyber-id-card-webgl={showWebGL ? "ready" : "fallback"}
      data-cyber-id-card-flipped={isFlipped ? "true" : "false"}
      data-cyber-id-card-quality={stats?.quality ?? perf.quality}
      data-cyber-id-card-draw-calls={stats?.drawCalls ?? 0}
    >
      {/* Reserved layout placeholder avoids CLS while full-viewport portal renders unclipped */}
      <div
        ref={placeholderRef}
        data-id-card-placeholder="true"
        className="relative w-full max-w-[520px] h-[460px] sm:h-[540px] lg:h-[600px]"
      >
        {/* Static accessible fallback (instant paint, reduced motion, no-WebGL, or context loss) */}
        <div
          className="absolute inset-0 transition-opacity duration-400"
          style={{ opacity: showWebGL ? 0 : 1, pointerEvents: showWebGL ? "none" : "auto" }}
        >
          <CyberIdCardFallback
            isFlipped={isFlipped}
            mode={perf.reducedMotion ? "reduced-motion" : "static"}
          />
        </div>

        {/* Live physics-driven 3D ID card WebGL scene (rendered in viewport-wide portal) */}
        {shouldUseWebGL && perf.quality !== "static" && (
          <CyberIdCardCanvas
            ref={canvasRef}
            placeholderRef={placeholderRef}
            perf={perf}
            initialQuality={perf.quality}
            initialFlipped={isFlipped}
            onReady={handleReady}
            onStats={handleStats}
            onFlipChange={setIsFlipped}
            onDragChange={setIsDragging}
            onContextLost={handleContextLost}
          />
        )}
      </div>

      <CardControls
        isFlipped={isFlipped}
        reducedMotion={perf.reducedMotion}
        onFlip={handleFlip}
        onReset={handleReset}
      />
    </div>
  );
}
