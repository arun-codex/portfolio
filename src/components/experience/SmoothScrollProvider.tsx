"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { useExperienceModeContext } from "@/components/providers/ExperienceModeProvider";
import { useAdaptiveQuality } from "@/hooks/useAdaptiveQuality";
import { useMotionPreferences } from "@/hooks/useMotionPreferences";
import { ensureGsapPlugins, gsap, ScrollTrigger } from "@/lib/motion/timelines";

/**
 * Single-clock Lenis + GSAP ScrollTrigger integration.
 * Strictly active ONLY in desktop 3D Mode with reduced-motion OFF and
 * quality >= HIGH. Preserves native scroll on touch, reduced motion,
 * terminal interfaces, chat panels, and modal dialogs.
 */
export function SmoothScrollProvider() {
  const { is3DActive } = useExperienceModeContext();
  const { profile } = useAdaptiveQuality();
  const { reducedMotion, isTouchPrimary, mounted } = useMotionPreferences();

  const shouldEnableLenis =
    mounted && is3DActive && !reducedMotion && !isTouchPrimary && profile.enableSmoothScroll;

  useEffect(() => {
    if (!shouldEnableLenis) return;

    ensureGsapPlugins();

    const lenis = new Lenis({
      autoRaf: false,
      smoothWheel: true,
      syncTouch: false,
      lerp: 0.095,
      prevent: (node) => {
        if (!(node instanceof HTMLElement)) return false;
        return Boolean(
          node.closest(
            "[data-lenis-prevent], [role='dialog'], .ask-arun-panel, .xterm, iframe, [data-terminal-window], .overflow-y-auto, .overflow-auto"
          )
        );
      },
    });

    lenis.on("scroll", ScrollTrigger.update);

    const updateLenis = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(updateLenis);
    gsap.ticker.lagSmoothing(0);

    // Smooth anchor navigation inside 3D desktop mode without blocking native hash updates
    const onAnchorClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest("a[href^='#']") as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || href === "#") return;
      const dest = document.querySelector(href);
      if (!dest) return;
      event.preventDefault();
      lenis.scrollTo(dest as HTMLElement, { offset: -72, duration: 0.9 });
      window.history.replaceState(null, "", href);
    };

    document.addEventListener("click", onAnchorClick);

    // Keep ScrollTrigger aligned when fonts/lazy images commit
    const refreshId = window.setTimeout(() => ScrollTrigger.refresh(), 300);

    return () => {
      window.clearTimeout(refreshId);
      document.removeEventListener("click", onAnchorClick);
      gsap.ticker.remove(updateLenis);
      lenis.off("scroll", ScrollTrigger.update);
      lenis.destroy();
    };
  }, [shouldEnableLenis]);

  return null;
}
