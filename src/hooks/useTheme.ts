"use client";

import { useState, useEffect, useCallback } from "react";
import { getStoredTheme, setStoredTheme } from "@/lib/utils";

export type Theme = "dark" | "light" | "cyberpunk" | "terminal" | "colobus" | "liquid-glass";

const THEME_ORDER: Theme[] = ["dark", "light", "cyberpunk", "terminal", "colobus", "liquid-glass"];

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.remove("light", "cyberpunk", "terminal", "colobus", "liquid-glass");
  if (theme === "light") root.classList.add("light");
  if (theme === "cyberpunk") root.classList.add("cyberpunk");
  if (theme === "terminal") root.classList.add("terminal");
  if (theme === "colobus") root.classList.add("colobus");
  if (theme === "liquid-glass") root.classList.add("liquid-glass");
}

function migrateLegacyTerminalFlag(): Theme | null {
  if (typeof window === "undefined") return null;
  try {
    const legacy = window.localStorage.getItem("arun-terminal-active");
    if (legacy === "true") {
      window.localStorage.setItem("arun-terminal-active", "false");
      setStoredTheme("terminal");
      return "terminal";
    }
  } catch {
    // Ignore storage failures
  }
  return null;
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>("dark");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
    const migrated = migrateLegacyTerminalFlag();
    const stored = migrated ?? getStoredTheme();
    if (stored) {
      setTheme(stored);
      applyTheme(stored);
    } else {
      const initial: Theme = "dark";
      setTheme(initial);
      applyTheme(initial);
    }
  }, []);

  const setSelectedTheme = useCallback((nextTheme: Theme) => {
    setTheme(nextTheme);
    setStoredTheme(nextTheme);
    applyTheme(nextTheme);
  }, []);

  const cycleTheme = useCallback(() => {
    setTheme((prev) => {
      const currentIndex = THEME_ORDER.indexOf(prev);
      const next = THEME_ORDER[(currentIndex + 1) % THEME_ORDER.length];
      setStoredTheme(next);
      applyTheme(next);
      return next;
    });
  }, []);

  // Keep backward compat: toggleTheme still cycles
  const toggleTheme = cycleTheme;

  return { theme, setTheme: setSelectedTheme, cycleTheme, toggleTheme, mounted };
}

