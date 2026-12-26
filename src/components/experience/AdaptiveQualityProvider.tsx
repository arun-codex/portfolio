"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  createAdaptiveQualityMonitor,
  detectInitialQualityTier,
  type QualityTier,
} from "@/lib/motion/performance";
import { MOTION_CLASS_NAMES } from "@/lib/motion/config";

interface AdaptiveQualityContextValue {
  tier: QualityTier;
  reportFrameDelta: (dtSeconds: number) => void;
  setManualTier: (tier: QualityTier | null) => void;
}

const DEFAULT_VALUE: AdaptiveQualityContextValue = {
  tier: "HIGH",
  reportFrameDelta: () => {},
  setManualTier: () => {},
};

const AdaptiveQualityContext = createContext<AdaptiveQualityContextValue>(DEFAULT_VALUE);

export function AdaptiveQualityProvider({ children }: { children: ReactNode }) {
  const [tier, setTier] = useState<QualityTier>("HIGH");
  const manualTierRef = useRef<QualityTier | null>(null);
  const monitorRef = useRef<ReturnType<typeof createAdaptiveQualityMonitor> | null>(null);

  useEffect(() => {
    const initial = detectInitialQualityTier();
    monitorRef.current = createAdaptiveQualityMonitor(initial);
    const raf = requestAnimationFrame(() => {
      setTier(initial);
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.setAttribute(MOTION_CLASS_NAMES.qualityRootAttr, tier);
  }, [tier]);

  const reportFrameDelta = useCallback((dtSeconds: number) => {
    if (manualTierRef.current !== null || !monitorRef.current) return;
    const next = monitorRef.current.sample(dtSeconds);
    if (next) {
      setTier(next);
    }
  }, []);

  const setManualTier = useCallback((nextTier: QualityTier | null) => {
    manualTierRef.current = nextTier;
    if (nextTier !== null) {
      monitorRef.current?.reset(nextTier);
      setTier(nextTier);
    } else {
      const auto = detectInitialQualityTier();
      monitorRef.current?.reset(auto);
      setTier(auto);
    }
  }, []);

  const value = useMemo<AdaptiveQualityContextValue>(
    () => ({ tier, reportFrameDelta, setManualTier }),
    [reportFrameDelta, setManualTier, tier]
  );

  return (
    <AdaptiveQualityContext.Provider value={value}>
      {children}
    </AdaptiveQualityContext.Provider>
  );
}

export function useAdaptiveQualityContext(): AdaptiveQualityContextValue {
  return useContext(AdaptiveQualityContext);
}
