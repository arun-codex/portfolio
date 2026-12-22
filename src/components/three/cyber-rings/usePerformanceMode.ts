"use client";

import { useEffect, useState, type RefObject } from "react";
import { prefersReducedMotion } from "../shared/motionPreferences";
import {
  detectWebGLSupport,
  getViewportTier,
  isLowPowerDevice,
} from "../shared/performance";
import { TIER_SETTINGS } from "./constants";
import type { PerformanceSettings, PerformanceTier } from "./types";

export function usePerformanceMode(
  containerRef: RefObject<HTMLElement | null>
): PerformanceSettings {
  const [env, setEnv] = useState<{
    tier: PerformanceTier;
    reducedMotion: boolean;
    webglSupported: boolean;
    isPageVisible: boolean;
    lowPower: boolean;
  }>({
    tier: "desktop",
    reducedMotion: false,
    webglSupported: false,
    isPageVisible: true,
    lowPower: false,
  });
  const [isInViewport, setIsInViewport] = useState(true);

  useEffect(() => {
    const motionQuery =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;

    const rafId = requestAnimationFrame(() => {
      setEnv({
        tier: getViewportTier(window.innerWidth),
        reducedMotion: prefersReducedMotion(),
        webglSupported: detectWebGLSupport(),
        isPageVisible: !document.hidden,
        lowPower: isLowPowerDevice(),
      });
    });

    const updateTier = () =>
      setEnv((prev) => ({ ...prev, tier: getViewportTier(window.innerWidth) }));
    const updateMotion = () =>
      setEnv((prev) => ({ ...prev, reducedMotion: Boolean(motionQuery?.matches) }));
    const onVisibility = () =>
      setEnv((prev) => ({ ...prev, isPageVisible: !document.hidden }));

    window.addEventListener("resize", updateTier, { passive: true });
    motionQuery?.addEventListener?.("change", updateMotion);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", updateTier);
      motionQuery?.removeEventListener?.("change", updateMotion);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setIsInViewport(entry.isIntersecting);
      },
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [containerRef]);

  const { tier, reducedMotion, webglSupported, isPageVisible, lowPower } = env;
  const base = TIER_SETTINGS[tier];

  return {
    tier,
    dprCap: lowPower ? Math.min(1.25, base.dprCap) : base.dprCap,
    packetCount: lowPower ? Math.max(2, Math.floor(base.packetCount * 0.6)) : base.packetCount,
    canvasScale: base.canvasScale,
    ringRadii: base.ringRadii,
    tiltScale: base.tiltScale,
    radialSegments: base.radialSegments,
    tubularSegments: lowPower ? Math.min(64, base.tubularSegments) : base.tubularSegments,
    enablePointerParallax: base.enablePointerParallax && !reducedMotion,
    enableDetailTicks: base.enableDetailTicks && !lowPower,
    reducedMotion,
    webglSupported,
    isInViewport,
    isPageVisible,
  };
}
