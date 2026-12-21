"use client";

import { useEffect, useState, type RefObject } from "react";
import { prefersReducedMotion } from "../shared/motionPreferences";
import {
  detectWebGLSupport,
  getViewportTier,
  isLowPowerDevice,
  type ViewportTier,
} from "../shared/performance";
import { getInitialShowcaseQuality } from "./constants";
import type { ShowcasePerformanceState } from "./types";

export function useShowcasePerformance(
  containerRef: RefObject<HTMLElement | null>
): ShowcasePerformanceState {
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
  const [isInViewport, setIsInViewport] = useState(false);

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

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setIsInViewport(entry.isIntersecting);
      },
      { rootMargin: "160px 0px", threshold: 0.02 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [containerRef]);

  const quality = env.ready
    ? getInitialShowcaseQuality(env.tier, env.reducedMotion, env.lowPower, env.webglSupported)
    : "static";

  return {
    tier: env.tier,
    quality,
    reducedMotion: env.reducedMotion,
    webglSupported: env.webglSupported,
    isInViewport,
    isPageVisible: env.isPageVisible,
    lowPower: env.lowPower,
    ready: env.ready,
  };
}
