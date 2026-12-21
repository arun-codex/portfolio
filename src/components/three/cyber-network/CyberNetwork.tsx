"use client";

import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import { CyberNetworkFallback } from "./CyberNetworkFallback";
import type { NetworkStats, NetworkVisualState } from "./types";
import { useNetworkPerformance } from "./useNetworkPerformance";

const CyberNetworkCanvas = dynamic(
  () => import("./CyberNetworkCanvas").then((m) => m.CyberNetworkCanvas),
  { ssr: false }
);

interface CyberNetworkProps {
  enabled: boolean;
}

export function CyberNetwork({ enabled }: CyberNetworkProps) {
  const perf = useNetworkPerformance();
  const [canvasReady, setCanvasReady] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [visualState, setVisualState] = useState<NetworkVisualState>("idle");
  const [stats, setStats] = useState<NetworkStats | null>(null);
  const [rippleCount, setRippleCount] = useState(0);
  const [syncCount, setSyncCount] = useState(0);

  const handleReady = useCallback((initialStats: NetworkStats) => {
    setStats(initialStats);
    setCanvasReady(true);
  }, []);

  const handleStats = useCallback((next: NetworkStats) => {
    setStats(next);
  }, []);

  const handleContextLost = useCallback(() => {
    setContextLost(true);
    setCanvasReady(false);
    setVisualState("fallback");
  }, []);

  const handleRippleTriggered = useCallback(() => {
    setRippleCount((c) => c + 1);
  }, []);

  const handleSyncEvent = useCallback(() => {
    setSyncCount((c) => c + 1);
  }, []);

  if (!enabled) {
    return null;
  }

  const shouldUseWebGL =
    perf.webglSupported && !perf.reducedMotion && perf.quality !== "static" && !contextLost;

  const effectiveState: NetworkVisualState = perf.reducedMotion
    ? "reduced-motion"
    : !shouldUseWebGL
    ? "fallback"
    : visualState;

  return (
    <div
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
      aria-hidden="true"
      data-cyber-network="active"
      data-cyber-network-webgl={shouldUseWebGL && canvasReady ? "ready" : "fallback"}
      data-cyber-network-state={effectiveState}
      data-cyber-network-quality={stats?.quality ?? perf.quality}
      data-cyber-network-nodes={stats?.nodeCount ?? 0}
      data-cyber-network-connections={stats?.connectionCount ?? 0}
      data-cyber-network-draw-calls={stats?.drawCalls ?? 0}
      data-cyber-network-ripples={rippleCount}
      data-cyber-network-sync={syncCount}
    >
      {/* Subtle dark atmospheric gradient anchoring the 3D field */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 20% 25%, rgba(139, 92, 246, 0.06) 0%, transparent 45%), radial-gradient(ellipse at 82% 70%, rgba(34, 211, 238, 0.05) 0%, transparent 45%)",
        }}
      />

      {/* Lightweight static SVG fallback (instant paint, reduced motion, no WebGL, or context loss) */}
      <div
        className="absolute inset-0 transition-opacity duration-500"
        style={{ opacity: shouldUseWebGL && canvasReady ? 0 : 1 }}
      >
        <CyberNetworkFallback mode={perf.reducedMotion ? "reduced-motion" : "static"} />
      </div>

      {/* Live 3D Three.js network background */}
      {shouldUseWebGL && perf.quality !== "static" && (
        <div
          className="absolute inset-0 transition-opacity duration-700"
          style={{ opacity: canvasReady ? 1 : 0 }}
        >
          <CyberNetworkCanvas
            perf={perf}
            initialQuality={perf.quality}
            onReady={handleReady}
            onStats={handleStats}
            onContextLost={handleContextLost}
            onVisualState={setVisualState}
            onRippleTriggered={handleRippleTriggered}
            onSyncEvent={handleSyncEvent}
          />
        </div>
      )}
    </div>
  );
}
