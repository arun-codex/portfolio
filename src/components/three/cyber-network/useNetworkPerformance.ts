"use client";

import { useEffect, useState } from "react";
import { prefersReducedMotion } from "../shared/motionPreferences";
import {
  detectWebGLSupport,
  getViewportTier,
  isLowPowerDevice,
  type ViewportTier,
} from "../shared/performance";
import { getInitialQuality } from "./constants";
import type { NetworkPerformanceState } from "./types";

export function useNetworkPerformance(): NetworkPerformanceState {
  const [env, setEnv] = useState<{
    tier: ViewportTier;
    reducedMotion: boolean;
    webglSupported: boolean;
    isPageVisible: boolean;
    lowPower: boolean;
    ready: boolean;
  }>({
    tier: "desktop",
    reducedMotion: false,
    webglSupported: false,
    isPageVisible: true,
    lowPower: false,
    ready: false,
  });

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
        ready: true,
      });
    });

    const onResize = () =>
      setEnv((prev) => ({ ...prev, tier: getViewportTier(window.innerWidth) }));
    const onMotionChange = () =>
      setEnv((prev) => ({ ...prev, reducedMotion: Boolean(motionQuery?.matches) }));
    const onVisibility = () =>
      setEnv((prev) => ({ ...prev, isPageVisible: !document.hidden }));

    window.addEventListener("resize", onResize, { passive: true });
    motionQuery?.addEventListener?.("change", onMotionChange);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      motionQuery?.removeEventListener?.("change", onMotionChange);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const quality = env.ready
    ? getInitialQuality(env.tier, env.reducedMotion, env.lowPower, env.webglSupported)
    : "static";

  return {
    tier: env.tier,
    quality,
    reducedMotion: env.reducedMotion,
    webglSupported: env.webglSupported,
    isPageVisible: env.isPageVisible,
    lowPower: env.lowPower,
  };
}
