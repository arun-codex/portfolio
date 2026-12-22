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
import { useThemeContext } from "@/components/providers/ThemeProvider";
import {
  captureScrollAnchor,
  EXPERIENCE_MODE_STORAGE_KEY,
  EXPERIENCE_TRANSITION_MS,
  parseStoredExperienceMode,
  readStoredExperienceMode,
  restoreScrollAnchor,
  writeStoredExperienceMode,
  type ExperienceMode,
  type ExperienceTransitionState,
} from "@/lib/experience-mode";

export interface ExperienceModeContextValue {
  /** Stored user preference independent of active theme. */
  preferredMode: ExperienceMode;
  /** True when user explicitly selected 3D mode. */
  is3DRequested: boolean;
  /** True when 3D mode is supported on the current theme (Arun Dark only). */
  is3DAvailable: boolean;
  /** Effective live state: Arun Dark + mounted + user opted into 3D. */
  is3DActive: boolean;
  /** True during cinematic activation or deactivation transition. */
  isTransitioning: boolean;
  transitionState: ExperienceTransitionState;
  /** True once client preference hydration has completed. */
  mounted: boolean;
  enable3D: () => void;
  disable3D: () => void;
  toggle3D: () => void;
}

const DEFAULT_VALUE: ExperienceModeContextValue = {
  preferredMode: "classic",
  is3DRequested: false,
  is3DAvailable: false,
  is3DActive: false,
  isTransitioning: false,
  transitionState: "idle",
  mounted: false,
  enable3D: () => {},
  disable3D: () => {},
  toggle3D: () => {},
};

const ExperienceModeContext = createContext<ExperienceModeContextValue>(DEFAULT_VALUE);

function prefersReducedMotionNow(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return Boolean(window.matchMedia("(prefers-reduced-motion: reduce)")?.matches);
}

export function ExperienceModeProvider({ children }: { children: ReactNode }) {
  const { theme, mounted: themeMounted } = useThemeContext();
  const [preferredMode, setPreferredMode] = useState<ExperienceMode>("classic");
  const [mounted, setMounted] = useState(false);
  const [transitionState, setTransitionState] =
    useState<ExperienceTransitionState>("idle");
  const [announcement, setAnnouncement] = useState("");

  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const generationRef = useRef(0);
  const pendingAnchorRef = useRef<ReturnType<typeof captureScrollAnchor>>(null);

  const clearTransitionTimer = useCallback(() => {
    if (transitionTimerRef.current !== null) {
      clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
  }, []);

  // Read saved preference post-mount without writing the default classic value first.
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const saved = readStoredExperienceMode();
      setPreferredMode(saved);
      setMounted(true);
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  // Synchronize explicit user preference across browser tabs cleanly.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== EXPERIENCE_MODE_STORAGE_KEY) return;
      const next = parseStoredExperienceMode(event.newValue);
      generationRef.current += 1;
      clearTransitionTimer();
      setTransitionState("idle");
      setPreferredMode(next);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [clearTransitionTimer]);

  // Cancel any in-flight transition timer on unmount.
  useEffect(() => {
    return () => {
      clearTransitionTimer();
    };
  }, [clearTransitionTimer]);

  const is3DAvailable = mounted && themeMounted && theme === "dark";
  const is3DRequested = preferredMode === "3d";
  const is3DActive = is3DAvailable && is3DRequested;

  // Keep lightweight root data attributes synced for CSS cinematic transitions.
  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    root.dataset.experienceMode = is3DActive ? "3d" : "classic";
    root.dataset.experienceTransition = transitionState;
    return () => {
      delete root.dataset.experienceTransition;
    };
  }, [is3DActive, transitionState]);

  // Reset transient transition state if user switches away from Arun Dark mid-transition.
  useEffect(() => {
    if (theme === "dark" || transitionState === "idle") return;
    generationRef.current += 1;
    clearTransitionTimer();
    const raf = requestAnimationFrame(() => {
      setTransitionState("idle");
    });
    return () => cancelAnimationFrame(raf);
  }, [clearTransitionTimer, theme, transitionState]);

  // Restore scroll anchor gently after layout mode commits.
  useEffect(() => {
    const anchor = pendingAnchorRef.current;
    if (!anchor) return;
    pendingAnchorRef.current = null;
    const raf1 = requestAnimationFrame(() => {
      restoreScrollAnchor(anchor);
      requestAnimationFrame(() => {
        restoreScrollAnchor(anchor);
      });
    });
    return () => cancelAnimationFrame(raf1);
  }, [is3DActive]);

  const applyMode = useCallback(
    (next: ExperienceMode) => {
      const currentGen = ++generationRef.current;
      clearTransitionTimer();
      pendingAnchorRef.current = captureScrollAnchor();

      writeStoredExperienceMode(next);
      setPreferredMode(next);

      if (theme !== "dark") {
        setTransitionState("idle");
        return;
      }

      const reduced = prefersReducedMotionNow();
      setAnnouncement(next === "3d" ? "3D mode enabled." : "3D mode disabled.");

      if (reduced) {
        setTransitionState("idle");
        return;
      }

      const nextState: ExperienceTransitionState =
        next === "3d" ? "enabling" : "disabling";
      const duration =
        next === "3d"
          ? EXPERIENCE_TRANSITION_MS.enabling
          : EXPERIENCE_TRANSITION_MS.disabling;

      setTransitionState(nextState);
      transitionTimerRef.current = setTimeout(() => {
        if (generationRef.current === currentGen) {
          setTransitionState("idle");
          transitionTimerRef.current = null;
        }
      }, duration);
    },
    [clearTransitionTimer, theme]
  );

  const enable3D = useCallback(() => applyMode("3d"), [applyMode]);
  const disable3D = useCallback(() => applyMode("classic"), [applyMode]);
  const toggle3D = useCallback(() => {
    applyMode(preferredMode === "3d" ? "classic" : "3d");
  }, [applyMode, preferredMode]);

  const value = useMemo<ExperienceModeContextValue>(
    () => ({
      preferredMode,
      is3DRequested,
      is3DAvailable,
      is3DActive,
      isTransitioning: transitionState !== "idle",
      transitionState,
      mounted,
      enable3D,
      disable3D,
      toggle3D,
    }),
    [
      disable3D,
      enable3D,
      is3DActive,
      is3DAvailable,
      is3DRequested,
      mounted,
      preferredMode,
      toggle3D,
      transitionState,
    ]
  );

  return (
    <ExperienceModeContext.Provider value={value}>
      {children}
      {/* Polite screen-reader announcement for explicit mode changes only */}
      <span
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {announcement}
      </span>
    </ExperienceModeContext.Provider>
  );
}

export function useExperienceModeContext(): ExperienceModeContextValue {
  return useContext(ExperienceModeContext);
}
