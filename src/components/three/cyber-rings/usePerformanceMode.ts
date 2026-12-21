"use client";

import { useEffect, useState, type RefObject } from "react";
import { TIER_SETTINGS } from "./constants";
import type { PerformanceSettings, PerformanceTier } from "./types";

function getTierForWidth(width: number): PerformanceTier {
  if (width >= 1280) return "desktop";
  if (width >= 1024) return "laptop";
  if (width >= 768) return "tablet";
  return "mobile";
}

function detectWebGLSupport(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("experimental-webgl");
    if (!gl) return false;
    const ext = (gl as WebGLRenderingContext).getExtension("WEBGL_lose_context");
    if (ext) ext.loseContext();
    return true;
  } catch {
    return false;
  }
}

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
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const nav = navigator as Navigator & { deviceMemory?: number };

    const rafId = requestAnimationFrame(() => {
      const cores = typeof nav.hardwareConcurrency === "number" ? nav.hardwareConcurrency : 4;
      const mem = typeof nav.deviceMemory === "number" ? nav.deviceMemory : 8;
      setEnv({
        tier: getTierForWidth(window.innerWidth),
        reducedMotion: motionQuery.matches,
        webglSupported: detectWebGLSupport(),
        isPageVisible: !document.hidden,
        lowPower: cores <= 2 || mem <= 2,
      });
    });

    const updateTier = () =>
      setEnv((prev) => ({ ...prev, tier: getTierForWidth(window.innerWidth) }));
    const updateMotion = () =>
      setEnv((prev) => ({ ...prev, reducedMotion: motionQuery.matches }));
    const onVisibility = () =>
      setEnv((prev) => ({ ...prev, isPageVisible: !document.hidden }));

    window.addEventListener("resize", updateTier, { passive: true });
    motionQuery.addEventListener?.("change", updateMotion);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", updateTier);
      motionQuery.removeEventListener?.("change", updateMotion);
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
