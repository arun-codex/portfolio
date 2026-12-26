"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown } from "lucide-react";
import { useThemeContext } from "@/components/providers/ThemeProvider";
import { useWinterMode } from "@/hooks/useWinterMode";
import { WinterModeToggle } from "@/components/winter/WinterModeToggle";
import {
  ALL_THEME_IDS,
  THEME_EXPERIENCE_REGISTRY,
} from "@/lib/experience/theme-registry";
import type { Theme } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";

function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage denial
  }
}

/**
 * Restored original Arun Terminal full-screen experience (pre-4.0 iframe implementation).
 * Mounted via React Portal ONLY when `theme === "terminal"` so:
 * - Zero hidden iframes on other themes
 * - Full viewport coverage unclipped by floating navbar or transformed ancestors
 * - Original Dark / Light Terminal mode & Winter Mode toggle preserved
 * - Returns cleanly to main portfolio with scroll position preserved
 */
export function LegacyArunTerminalOverlay() {
  const { theme, setTheme, mounted } = useThemeContext();
  const { enabled: winterEnabled, setEnabled: setWinterEnabled } = useWinterMode();
  const [menuOpen, setMenuOpen] = useState(false);
  const [terminalMode, setTerminalMode] = useState<"dark" | "light">("dark");
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const savedScrollRef = useRef(0);

  const active = mounted && theme === "terminal";

  useEffect(() => {
    if (!active) return;
    const saved = safeGet("arun-terminal-mode");
    const mode: "dark" | "light" = saved === "light" ? "light" : "dark";
    const raf = requestAnimationFrame(() => setTerminalMode(mode));

    savedScrollRef.current = window.scrollY;
    try {
      window.sessionStorage.setItem("arun-main-scroll-y", String(Math.round(window.scrollY)));
    } catch {
      // Ignore
    }
    safeSet("arun-terminal-active", "true");

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.dataset.arunTerminal = "true";
    document.documentElement.dataset.arunTerminalMode = mode;

    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = prevOverflow;
      delete document.documentElement.dataset.arunTerminal;
      delete document.documentElement.dataset.arunTerminalMode;
      safeSet("arun-terminal-active", "false");
      window.scrollTo({ top: savedScrollRef.current, behavior: "instant" as ScrollBehavior });
    };
  }, [active]);

  useEffect(() => {
    if (!active) return;
    document.documentElement.dataset.arunTerminalMode = terminalMode;
    try {
      iframeRef.current?.contentDocument?.documentElement.classList.toggle(
        "arun-terminal-light",
        terminalMode === "light"
      );
    } catch {
      // Ignore if frame not ready
    }
    try {
      iframeRef.current?.contentWindow?.postMessage(
        { type: "arun-terminal-mode", mode: terminalMode },
        window.location.origin
      );
    } catch {
      // Ignore
    }
  }, [active, terminalMode]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  // Validated same-origin bridge forwarding allowlisted Winter commands to the single WinterEngine
  useEffect(() => {
    if (!active) return;
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.source !== iframeRef.current?.contentWindow) return;
      const payload = event.data as { type?: string; action?: string } | null;
      if (!payload || payload.type !== "arunx-winter-command") return;
      const action = payload.action;
      if (action === "winter-on") {
        setWinterEnabled(true);
      } else if (action === "winter-off") {
        setWinterEnabled(false);
      } else if (action === "winter-status") {
        iframeRef.current?.contentWindow?.postMessage(
          { type: "arunx-winter-status", enabled: winterEnabled },
          window.location.origin
        );
      } else if (action && ["clear", "gust", "light", "normal"].includes(action)) {
        window.dispatchEvent(new CustomEvent("arunx:winter-command", { detail: { action } }));
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [active, setWinterEnabled, winterEnabled]);

  if (!active || typeof document === "undefined") return null;

  const toggleTerminalMode = () => {
    setTerminalMode((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      safeSet("arun-terminal-mode", next);
      return next;
    });
  };

  return createPortal(
    <div
      data-legacy-arun-terminal-overlay="true"
      className="fixed inset-0 z-[200] bg-black"
    >
      {/* Original floating bottom-left theme & winter controls */}
      <div className="fixed bottom-5 left-5 z-[210] font-mono">
        {menuOpen && (
          <div
            className={cn(
              "mb-2 w-[220px] rounded-[8px] border p-2 shadow-2xl backdrop-blur-md",
              terminalMode === "light"
                ? "border-[#058a4b]/35 bg-white/95 text-[#0f172a]"
                : "border-[#00ff88]/30 bg-[#050807]/95 text-white"
            )}
          >
            <div
              className={cn(
                "px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.18em]",
                terminalMode === "light" ? "text-[#058a4b]" : "text-[#00ff88]/70"
              )}
            >
              Switch Theme
            </div>
            <div className="flex flex-col gap-1">
              {ALL_THEME_IDS.filter((id) => id !== "terminal").map((id: Theme) => {
                const cfg = THEME_EXPERIENCE_REGISTRY[id];
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      safeSet("arun-terminal-active", "false");
                      setMenuOpen(false);
                      setTheme(id);
                    }}
                    className={cn(
                      "flex items-center justify-between rounded-[4px] px-3 py-2 text-xs transition cursor-pointer",
                      terminalMode === "light"
                        ? "text-[#1e293b] hover:bg-[#058a4b]/10 hover:text-[#058a4b]"
                        : "text-white/85 hover:bg-[#00ff88]/15 hover:text-[#00ff88]"
                    )}
                  >
                    <span className="flex items-center gap-1.5 font-medium">
                      <span aria-hidden="true">{cfg.iconEmoji}</span>
                      {cfg.name}
                    </span>
                    <span
                      className={cn(
                        "text-[10px] uppercase tracking-wider",
                        terminalMode === "light" ? "text-slate-400" : "text-white/40"
                      )}
                    >
                      Select
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-pressed="true"
                className={cn(
                  "flex items-center justify-between rounded-[4px] border px-3 py-2 text-xs",
                  terminalMode === "light"
                    ? "border-[#058a4b]/50 bg-[#058a4b]/15 text-[#058a4b]"
                    : "border-[#00ff88]/50 bg-[#00ff88]/15 text-[#00ff88]"
                )}
              >
                <span className="flex items-center gap-1.5 font-medium">
                  <span aria-hidden="true">⌨️</span>
                  Arun Terminal
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider">
                  Active
                </span>
              </button>
            </div>

            <div
              className={cn(
                "mt-2 border-t pt-2",
                terminalMode === "light" ? "border-[#058a4b]/20" : "border-[#00ff88]/20"
              )}
            >
              <button
                type="button"
                onClick={toggleTerminalMode}
                aria-pressed={terminalMode === "light"}
                className={cn(
                  "flex w-full items-center justify-between rounded-[4px] border px-3 py-2 text-xs transition cursor-pointer",
                  terminalMode === "light"
                    ? "border-[#058a4b]/35 text-[#0f172a] hover:bg-[#058a4b]/10"
                    : "border-[#00ff88]/30 bg-transparent text-white/90 hover:bg-[#00ff88]/15"
                )}
              >
                <span className="flex items-center gap-1.5 font-medium">
                  <span aria-hidden="true">{terminalMode === "light" ? "☀️" : "🌑"}</span>
                  Terminal Mode
                </span>
                <span
                  className={cn(
                    "text-[10px] font-semibold uppercase tracking-wider",
                    terminalMode === "light" ? "text-[#058a4b]" : "text-[#00ff88]"
                  )}
                >
                  {terminalMode === "light" ? "Light" : "Dark"}
                </span>
              </button>
            </div>
          </div>
        )}

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            className={cn(
              "flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium shadow-lg backdrop-blur-md transition cursor-pointer",
              terminalMode === "light"
                ? "border-[#058a4b]/40 bg-white/95 text-[#058a4b] hover:bg-[#058a4b]/10"
                : "border-[#00ff88]/40 bg-[#050807]/90 text-[#00ff88] hover:bg-[#00ff88]/15"
            )}
          >
            <span>Theme: Arun Terminal</span>
            <ChevronDown
              size={14}
              className={cn("transition-transform", !menuOpen && "rotate-180")}
            />
          </button>
          <WinterModeToggle variant={terminalMode === "light" ? "light" : "terminal"} />
        </div>
      </div>

      <iframe
        ref={iframeRef}
        src="/mithlesh-portfolio/index.html"
        title="Arun Kumar Portfolio — Terminal"
        onLoad={() => {
          try {
            iframeRef.current?.contentDocument?.documentElement.classList.toggle(
              "arun-terminal-light",
              terminalMode === "light"
            );
            iframeRef.current?.contentWindow?.postMessage(
              { type: "arun-terminal-mode", mode: terminalMode },
              window.location.origin
            );
          } catch {
            // Ignore
          }
        }}
        className="h-full w-full border-0"
      />
    </div>,
    document.body
  );
}
