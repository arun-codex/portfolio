"use client";

import { useCallback, useEffect, useState } from "react";
import {
  parseStoredWinterMode,
  readStoredWinterMode,
  WINTER_MODE_EVENT,
  WINTER_MODE_STORAGE_KEY,
  writeStoredWinterMode,
} from "@/lib/winter/config";

export interface UseWinterModeResult {
  enabled: boolean;
  mounted: boolean;
  setEnabled: (next: boolean) => void;
  toggle: () => void;
}

/**
 * Single authoritative Winter Mode state hook synced across navbar toggle,
 * simulation canvas, and multiple browser tabs. Defaults OFF for first-time
 * visitors while preserving explicitly saved preferences.
 */
export function useWinterMode(): UseWinterModeResult {
  const [enabled, setEnabledState] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      setEnabledState(readStoredWinterMode());
      setMounted(true);
    });

    const handleCustom = (event: Event) => {
      const ce = event as CustomEvent<boolean>;
      if (typeof ce.detail === "boolean") {
        setEnabledState(ce.detail);
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== WINTER_MODE_STORAGE_KEY) return;
      setEnabledState(parseStoredWinterMode(event.newValue));
    };

    window.addEventListener(WINTER_MODE_EVENT, handleCustom);
    window.addEventListener("storage", handleStorage);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener(WINTER_MODE_EVENT, handleCustom);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const setEnabled = useCallback((next: boolean) => {
    writeStoredWinterMode(next);
    setEnabledState(next);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent(WINTER_MODE_EVENT, { detail: next }));
    }
  }, []);

  const toggle = useCallback(() => {
    setEnabled(!enabled);
  }, [enabled, setEnabled]);

  return { enabled, mounted, setEnabled, toggle };
}
