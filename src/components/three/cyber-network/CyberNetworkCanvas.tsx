"use client";

import { useEffect, useRef } from "react";
import {
  subscribeCyberRingEvents,
  subscribeIdCardEvents,
  subscribeProjectShowcaseEvents,
  subscribeSkillsExplorerEvents,
} from "../shared/interactionEvents";
import type { AdaptiveQualityLevel } from "../shared/performance";
import { NetworkEngine } from "./NetworkEngine";
import type { NetworkPerformanceState, NetworkStats, NetworkVisualState } from "./types";

const INTERACTIVE_SELECTOR =
  "a, button, input, textarea, select, label, [role='button'], [role='dialog'], [role='menu'], [data-cyber-rings], [data-cyber-id-card], [data-project-showcase], [data-skills-explorer], header, nav, footer, .glass";

interface CyberNetworkCanvasProps {
  perf: NetworkPerformanceState;
  initialQuality: Exclude<AdaptiveQualityLevel, "static">;
  onReady: (stats: NetworkStats) => void;
  onStats: (stats: NetworkStats) => void;
  onContextLost: () => void;
  onVisualState: (state: NetworkVisualState) => void;
  onRippleTriggered: () => void;
  onSyncEvent: () => void;
}

export function CyberNetworkCanvas({
  perf,
  initialQuality,
  onReady,
  onStats,
  onContextLost,
  onVisualState,
  onRippleTriggered,
  onSyncEvent,
}: CyberNetworkCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<NetworkEngine | null>(null);
  const pageVisibleRef = useRef(perf.isPageVisible);

  // Store latest callbacks in refs so listener setup doesn't recreate the WebGL context
  const callbacksRef = useRef({
    onReady,
    onStats,
    onContextLost,
    onVisualState,
    onRippleTriggered,
    onSyncEvent,
  });
  useEffect(() => {
    callbacksRef.current = {
      onReady,
      onStats,
      onContextLost,
      onVisualState,
      onRippleTriggered,
      onSyncEvent,
    };
  }, [onContextLost, onReady, onRippleTriggered, onStats, onSyncEvent, onVisualState]);

  useEffect(() => {
    pageVisibleRef.current = perf.isPageVisible;
    engineRef.current?.setPaused(!perf.isPageVisible);
  }, [perf.isPageVisible]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let engine: NetworkEngine;
    try {
      engine = new NetworkEngine({
        host,
        initialQuality,
        tier: perf.tier,
        onContextLost: () => callbacksRef.current.onContextLost(),
        onStatsChange: (stats) => callbacksRef.current.onStats(stats),
      });
    } catch {
      callbacksRef.current.onContextLost();
      return;
    }

    engineRef.current = engine;
    callbacksRef.current.onReady(engine.getStats());

    let scrollTimer: ReturnType<typeof setTimeout> | null = null;
    let pointerDownPos: { x: number; y: number } | null = null;
    let stateResetTimer: ReturnType<typeof setTimeout> | null = null;

    const scheduleIdleReset = (ms: number) => {
      if (stateResetTimer) clearTimeout(stateResetTimer);
      stateResetTimer = setTimeout(() => {
        callbacksRef.current.onVisualState("idle");
      }, ms);
    };

    const onResize = () => {
      engine.resize(window.innerWidth, window.innerHeight);
    };

    const onScroll = () => {
      engine.setScrollY(window.scrollY);
      if (scrollTimer) clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => {
        engine.refreshExclusionZones();
      }, 120);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      engine.setPointer(e.clientX, e.clientY);
    };

    const onPointerLeave = () => {
      engine.clearPointer();
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onClick = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (!target) return;
      if (target.closest(INTERACTIVE_SELECTOR)) return;

      // Ignore text selection drags or mobile swipes
      const sel = window.getSelection()?.toString();
      if (sel && sel.length > 0) return;
      if (pointerDownPos) {
        const dx = e.clientX - pointerDownPos.x;
        const dy = e.clientY - pointerDownPos.y;
        if (dx * dx + dy * dy > 64) return;
      }

      const fired = engine.triggerRippleAtScreen(e.clientX, e.clientY, false);
      if (fired) {
        callbacksRef.current.onRippleTriggered();
        callbacksRef.current.onVisualState("ripple");
        scheduleIdleReset(1400);
      }
    };

    // Optional decoupled synchronization with Phase 1 Cyber Rings
    const unsubscribeRings = subscribeCyberRingEvents((detail) => {
      if (detail.type === "hover-scan") {
        engine.setPortraitHover(true);
        callbacksRef.current.onSyncEvent();
        callbacksRef.current.onVisualState("hover-sync");
      } else if (detail.type === "scan-end") {
        engine.setPortraitHover(false);
        scheduleIdleReset(350);
      } else if (detail.type === "click-pulse") {
        const cx = detail.centerX ?? window.innerWidth * 0.72;
        const cy = detail.centerY ?? window.innerHeight * 0.5;
        engine.triggerRippleAtScreen(cx, cy, true);
        callbacksRef.current.onSyncEvent();
        callbacksRef.current.onVisualState("pulse-sync");
        scheduleIdleReset(1600);
      }
    });

    // Optional decoupled synchronization with Phase 3 draggable ID card
    const unsubscribeIdCard = subscribeIdCardEvents((detail) => {
      if (detail.type === "drag-start") {
        engine.setPortraitHover(true);
        callbacksRef.current.onSyncEvent();
      } else if (detail.type === "drag-move" && detail.screenX !== undefined && detail.screenY !== undefined) {
        engine.setPointer(detail.screenX, detail.screenY);
      } else if (detail.type === "release") {
        engine.setPortraitHover(false);
        const cx = detail.screenX ?? window.innerWidth * 0.72;
        const cy = detail.screenY ?? window.innerHeight * 0.5;
        engine.triggerRippleAtScreen(cx, cy, true);
        callbacksRef.current.onSyncEvent();
      } else if (detail.type === "flip") {
        const cx = detail.screenX ?? window.innerWidth * 0.72;
        const cy = detail.screenY ?? window.innerHeight * 0.5;
        engine.triggerRippleAtScreen(cx, cy, true);
        callbacksRef.current.onSyncEvent();
      }
    });

    // Optional decoupled synchronization with Phase 4 3D project showcase
    const unsubscribeShowcase = subscribeProjectShowcaseEvents((detail) => {
      if (detail.type === "project-change" || detail.type === "laptop-open") {
        const cx = detail.screenX ?? window.innerWidth * 0.36;
        const cy = detail.screenY ?? window.innerHeight * 0.5;
        engine.triggerRippleAtScreen(cx, cy, true);
        callbacksRef.current.onSyncEvent();
      } else if (detail.type === "preview-open") {
        engine.setPaused(true);
      } else if (detail.type === "preview-close") {
        engine.setPaused(!pageVisibleRef.current);
      }
    });

    // Optional decoupled synchronization with Phase 5 3D skills explorer
    const unsubscribeSkills = subscribeSkillsExplorerEvents((detail) => {
      if (detail.type === "skill-select") {
        const cx = detail.screenX ?? window.innerWidth * 0.42;
        const cy = detail.screenY ?? window.innerHeight * 0.5;
        engine.triggerRippleAtScreen(cx, cy, true);
        callbacksRef.current.onSyncEvent();
      }
    });

    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", onPointerLeave, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("click", onClick, { passive: true });

    return () => {
      if (scrollTimer) clearTimeout(scrollTimer);
      if (stateResetTimer) clearTimeout(stateResetTimer);
      unsubscribeRings();
      unsubscribeIdCard();
      unsubscribeShowcase();
      unsubscribeSkills();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("click", onClick);
      engine.dispose();
      engineRef.current = null;
    };
  }, [initialQuality, perf.tier]);

  return <div ref={hostRef} className="w-full h-full pointer-events-none" aria-hidden="true" />;
}
