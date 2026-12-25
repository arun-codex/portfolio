"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { useWinterMode } from "@/hooks/useWinterMode";

const WinterCanvas = dynamic(
  () => import("./WinterCanvas").then((m) => m.WinterCanvas),
  { ssr: false }
);

/**
 * Lazy orchestrator for Winter Mode 2.0.
 * Zero canvas mount, zero engine chunk fetch, and zero listeners while Winter Mode is OFF.
 * Keeps WinterCanvas mounted briefly (~600ms) while melting away after disabling.
 */
export function WinterScene() {
  const { enabled, mounted } = useWinterMode();
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    if (!mounted) return;
    const raf = requestAnimationFrame(() => {
      if (enabled) {
        setRendered(true);
        document.documentElement.dataset.winterMode = "active";
      } else {
        delete document.documentElement.dataset.winterMode;
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [enabled, mounted]);

  const handleMeltComplete = useCallback(() => {
    setRendered(false);
  }, []);

  if (!mounted || (!enabled && !rendered)) {
    return null;
  }

  return <WinterCanvas active={enabled} onMeltComplete={handleMeltComplete} />;
}
