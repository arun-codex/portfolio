"use client";

import { useEffect, useState } from "react";
import {
  isReducedMotionPreferred,
  isTouchPrimaryDevice,
  supportsFinePointerHover,
} from "@/lib/motion/accessibility";

export interface MotionPreferences {
  reducedMotion: boolean;
  isTouchPrimary: boolean;
  finePointerHover: boolean;
  mounted: boolean;
}

export function useMotionPreferences(): MotionPreferences {
  const [prefs, setPrefs] = useState<MotionPreferences>({
    reducedMotion: false,
    isTouchPrimary: false,
    finePointerHover: false,
    mounted: false,
  });

  useEffect(() => {
    const update = () => {
      setPrefs({
        reducedMotion: isReducedMotionPreferred(),
        isTouchPrimary: isTouchPrimaryDevice(),
        finePointerHover: supportsFinePointerHover(),
        mounted: true,
      });
    };

    const raf = requestAnimationFrame(update);
    const motionMq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const pointerMq = window.matchMedia?.("(pointer: coarse)");
    const hoverMq = window.matchMedia?.("(any-hover: hover) and (any-pointer: fine)");

    motionMq?.addEventListener?.("change", update);
    pointerMq?.addEventListener?.("change", update);
    hoverMq?.addEventListener?.("change", update);

    return () => {
      cancelAnimationFrame(raf);
      motionMq?.removeEventListener?.("change", update);
      pointerMq?.removeEventListener?.("change", update);
      hoverMq?.removeEventListener?.("change", update);
    };
  }, []);

  return prefs;
}
