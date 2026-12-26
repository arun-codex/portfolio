"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { navbarVariants, mobileMenuVariants } from "@/lib/animations";
import { useLiquidRefraction } from "@/hooks/useLiquidRefraction";
import { useScrollSpy } from "@/hooks/useScrollSpy";
import { useThemeContext } from "@/components/providers/ThemeProvider";
import { useExperienceMode } from "@/hooks/useExperienceMode";
import { AnimatedBackgroundIndicator } from "@/components/motion/AnimatedBackground";
import { ThreeDModeButton } from "@/components/ui/ThreeDModeButton";
import { WinterModeToggle } from "@/components/winter/WinterModeToggle";
import { navLinks, personal } from "@/data/personal";
import { cn } from "@/lib/utils";
import { ScrambleText } from "@/components/ui/ScrambleText";
import { Menu, X, ChevronDown, Terminal as TerminalIcon } from "lucide-react";

function safeStorageGet(storage: "local" | "session", key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return (storage === "local" ? window.localStorage : window.sessionStorage).getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(storage: "local" | "session", key: string, value: string): void {
  if (typeof window === "undefined") return;
  try {
    (storage === "local" ? window.localStorage : window.sessionStorage).setItem(key, value);
  } catch {
    // Storage may be unavailable or denied by browser privacy settings
  }
}

const sectionIds = navLinks.map((l) => l.href.replace("#", ""));

/* Numeric prefix labels for cyberpunk mode */
const cyberpunkNavLabels: Record<string, string> = {
  Home: "01_HOME",
  About: "02_ABOUT",
  Skills: "03_SKILLS",
  Projects: "04_PROJECTS",
  Certifications: "05_CERTS",
  Resume: "06_RESUME",
  Contact: "07_CONTACT",
};

const themeOptions = [
  { key: "dark", label: "Arun Dark", icon: "🌑" },
  { key: "light", label: "Light", icon: "☀️" },
  { key: "cyberpunk", label: "Cyberpunk", icon: "⚡" },
  { key: "colobus", label: "Colobus Curio", icon: "🎨" },
  { key: "liquid-glass", label: "Liquid Glass", icon: "💧" },
] as const;

function ThemeMenuControl({
  theme,
  setTheme,
  isCyberpunk,
  open,
  onToggle,
  onClose,
}: {
  theme: string;
  setTheme: (theme: (typeof themeOptions)[number]["key"]) => void;
  isCyberpunk: boolean;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
}) {
  const isLiquidGlass = theme === "liquid-glass";
  const popoverLens = useLiquidRefraction<HTMLDivElement>(isLiquidGlass && open);
  const [showMithleshSite, setShowMithleshSite] = useState(false);
  const [terminalThemeOpen, setTerminalThemeOpen] = useState(false);
  const [terminalMode, setTerminalMode] = useState<"dark" | "light">("dark");
  const terminalIframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const savedMode = safeStorageGet("local", "arun-terminal-mode");
      if (savedMode === "light" || savedMode === "dark") {
        setTerminalMode(savedMode);
      }
      const savedTerminalActive = safeStorageGet("local", "arun-terminal-active");
      if (savedTerminalActive === "true") {
        setShowMithleshSite(true);
      } else {
        const savedScroll = Number(safeStorageGet("session", "arun-main-scroll-y") || "0");
        if (savedScroll > 0) {
          window.scrollTo(0, savedScroll);
        }
      }
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (showMithleshSite) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const onScroll = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        safeStorageSet("session", "arun-main-scroll-y", String(Math.round(window.scrollY)));
      }, 100);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, [showMithleshSite]);

  useEffect(() => {
    try {
      terminalIframeRef.current?.contentDocument?.documentElement.classList.toggle(
        "arun-terminal-light",
        terminalMode === "light"
      );
    } catch {
      // Ignore
    }
    if (showMithleshSite) {
      document.documentElement.dataset.arunTerminal = "true";
      document.documentElement.dataset.arunTerminalMode = terminalMode;
    } else {
      delete document.documentElement.dataset.arunTerminal;
      delete document.documentElement.dataset.arunTerminalMode;
    }
    return () => {
      delete document.documentElement.dataset.arunTerminal;
      delete document.documentElement.dataset.arunTerminalMode;
    };
  }, [showMithleshSite, terminalMode]);

  const toggleTerminalMode = () => {
    setTerminalMode((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      safeStorageSet("local", "arun-terminal-mode", next);
      try {
        terminalIframeRef.current?.contentDocument?.documentElement.classList.toggle(
          "arun-terminal-light",
          next === "light"
        );
      } catch {
        // Ignore cross-origin frame access if unavailable
      }
      terminalIframeRef.current?.contentWindow?.postMessage(
        { type: "arun-terminal-mode", mode: next },
        "*"
      );
      return next;
    });
  };

  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  const panelClass = isCyberpunk
    ? "border border-[#FFFFFF] bg-black"
    : isLiquidGlass
    ? "liquid-theme-menu border border-[var(--border-subtle)] bg-[var(--bg-glass)] text-[var(--text-primary)]"
    : "border border-[var(--border-subtle)] bg-[var(--bg-glass)]";

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={onToggle}
        className={cn(
          "flex items-center gap-2 rounded-[var(--radius-sm)] px-3 py-2 text-sm transition-all duration-200",
          isCyberpunk
            ? "border border-[#333333] bg-black text-white hover:border-[#00FF00]"
            : isLiquidGlass
            ? "liquid-theme-toggle border border-[var(--border-subtle)] bg-[var(--bg-glass)] hover:bg-[var(--bg-surface-hover)]"
            : "border border-[var(--border-subtle)] bg-[var(--bg-glass)] hover:bg-[var(--bg-surface-hover)]"
        )}
        style={{ color: isCyberpunk ? "#FFFFFF" : isLiquidGlass ? "var(--accent-primary)" : "var(--text-secondary)" }}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span className={isCyberpunk ? "font-mono text-[11px] uppercase tracking-[0.08em]" : ""}>
          Theme
        </span>
        <ChevronDown size={14} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            ref={popoverLens}
            data-liquid-chrome
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className={cn(
              "absolute right-0 top-full z-[100] mt-2 w-[220px] max-w-[calc(100vw-24px)] rounded-[var(--radius-md)] p-2 shadow-2xl backdrop-blur-md",
              panelClass,
              isCyberpunk && "font-mono"
            )}
          >
            <div
              className={cn(
                "px-2 pb-2 text-[11px] font-semibold uppercase tracking-[0.18em]",
                isCyberpunk ? "text-[#FFFFFF]" : isLiquidGlass ? "text-[var(--accent-primary)]" : "text-[var(--text-muted)]"
              )}
            >
              Theme List
            </div>
            <div className="flex flex-col gap-1">
              {themeOptions.map((option) => {
                const isActive = theme === option.key;
                return (
                  <button
                    key={option.key}
                    onClick={() => {
                      setTheme(option.key);
                      safeStorageSet("local", "arun-terminal-active", "false");
                      onClose();
                    }}
                    className={cn(
                      "flex items-center justify-between rounded-[var(--radius-sm)] px-3 py-2 text-sm transition-all duration-200",
                      isCyberpunk && "text-[11px] uppercase tracking-[0.08em]"
                    )}
                    style={{
                      background: isActive
                        ? isCyberpunk
                          ? "#00FF00"
                          : isLiquidGlass
                          ? "var(--accent-primary-glow)"
                          : "var(--accent-primary)"
                        : "transparent",
                      color: isActive
                        ? isCyberpunk
                          ? "#000000"
                          : isLiquidGlass
                          ? "var(--accent-primary)"
                          : "#ffffff"
                        : isCyberpunk
                        ? "#FFFFFF"
                        : "var(--text-secondary)",
                      border: `1px solid ${
                        isActive
                          ? isCyberpunk
                            ? "#00FF00"
                            : isLiquidGlass
                            ? "var(--border-accent)"
                            : "var(--accent-primary)"
                          : isCyberpunk
                          ? "#333333"
                          : "transparent"
                      }`,
                    }}
                    aria-pressed={isActive}
                  >
                    <span className="font-medium flex items-center gap-1.5">
                      <span className="text-xs" aria-hidden="true">{option.icon}</span>
                      {option.label}
                    </span>
                    <span
                      className="text-[11px] uppercase tracking-[0.16em]"
                      style={{
                        color: isActive
                          ? isCyberpunk
                            ? "#00FF00"
                            : isLiquidGlass
                            ? "var(--accent-primary)"
                            : "#ffffff"
                          : isCyberpunk
                          ? "#888888"
                          : "var(--text-muted)",
                      }}
                    >
                      {isActive ? "Active" : "Select"}
                    </span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  safeStorageSet("local", "arun-terminal-active", "true");
                  setShowMithleshSite(true);
                  onClose();
                }}
                className={cn(
                  "flex items-center justify-between rounded-[var(--radius-sm)] px-3 py-2 text-sm transition-all duration-200",
                  isCyberpunk && "text-[11px] uppercase tracking-[0.08em]"
                )}
                style={{
                  background: "transparent",
                  color: isCyberpunk ? "#FFFFFF" : "var(--text-secondary)",
                  border: `1px solid ${isCyberpunk ? "#333333" : "transparent"}`,
                }}
              >
                <span className="font-medium flex items-center gap-1.5">
                  <span className="text-xs" aria-hidden="true">⌨️</span>
                  Arun Terminal
                </span>
                <span
                  className="text-[11px] uppercase tracking-[0.16em]"
                  style={{
                    color: isCyberpunk ? "#888888" : "var(--text-muted)",
                  }}
                >
                  Select
                </span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <div
        aria-hidden={!showMithleshSite}
        className={
          showMithleshSite
            ? "fixed inset-0 z-[200] bg-black"
            : "pointer-events-none invisible fixed inset-0 -z-10 opacity-0"
        }
      >
        {showMithleshSite && (
          <div className="fixed bottom-5 left-5 z-[210] font-mono">
            {terminalThemeOpen && (
              <div
                className={cn(
                  "mb-2 w-[210px] rounded-[var(--radius-md)] border p-2 shadow-2xl backdrop-blur-md",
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
                  {themeOptions.map((option) => (
                    <button
                      key={option.key}
                      type="button"
                      onClick={() => {
                        setTheme(option.key);
                        safeStorageSet("local", "arun-terminal-active", "false");
                        setTerminalThemeOpen(false);
                        setShowMithleshSite(false);
                      }}
                      className={cn(
                        "flex items-center justify-between rounded-[var(--radius-sm)] px-3 py-2 text-xs transition",
                        terminalMode === "light"
                          ? "text-[#1e293b] hover:bg-[#058a4b]/10 hover:text-[#058a4b]"
                          : "text-white/85 hover:bg-[#00ff88]/15 hover:text-[#00ff88]"
                      )}
                    >
                      <span className="flex items-center gap-1.5 font-medium">
                        <span aria-hidden="true">{option.icon}</span>
                        {option.label}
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
                  ))}
                  <button
                    type="button"
                    onClick={() => setTerminalThemeOpen(false)}
                    aria-pressed="true"
                    className={cn(
                      "flex items-center justify-between rounded-[var(--radius-sm)] border px-3 py-2 text-xs",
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
                      "mb-1.5 flex w-full items-center justify-between rounded-[var(--radius-sm)] border px-3 py-2 text-xs transition",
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
                onClick={() => setTerminalThemeOpen((prev) => !prev)}
                aria-expanded={terminalThemeOpen}
                className={cn(
                  "flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium shadow-lg backdrop-blur-md transition",
                  terminalMode === "light"
                    ? "border-[#058a4b]/40 bg-white/95 text-[#058a4b] hover:bg-[#058a4b]/10"
                    : "border-[#00ff88]/40 bg-[#050807]/90 text-[#00ff88] hover:bg-[#00ff88]/15"
                )}
              >
                <span>Theme: Arun Terminal</span>
                <ChevronDown
                  size={14}
                  className={cn("transition-transform", !terminalThemeOpen && "rotate-180")}
                />
              </button>
              <WinterModeToggle variant={terminalMode === "light" ? "light" : "terminal"} />
            </div>
          </div>
        )}
        <iframe
          ref={terminalIframeRef}
          src="/mithlesh-portfolio/index.html"
          title="Arun Kumar Portfolio"
          tabIndex={showMithleshSite ? 0 : -1}
          onLoad={() => {
            terminalIframeRef.current?.contentWindow?.postMessage(
              { type: "arun-terminal-mode", mode: terminalMode },
              "*"
            );
          }}
          className="h-full w-full border-0"
        />
      </div>
    </div>
  );
}

export function Navbar() {
  const [brandReplay, setBrandReplay] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState(false);
  const activeId = useScrollSpy(sectionIds);
  const { theme, setTheme, mounted } = useThemeContext();
  const { is3DActive } = useExperienceMode();
  const isCyberpunk = theme === "cyberpunk";
  const isFloating3D = is3DActive && theme === "dark";
  const navLens = useLiquidRefraction<HTMLElement>(theme === "liquid-glass");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobileOpen]);

  /* ── Cyberpunk Navbar ── */
  if (isCyberpunk) {
    return (
      <header
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 50,
          height: "80px",
          background: "#000000",
          borderBottom: "1px solid #FFFFFF",
          display: "flex",
          alignItems: "center",
        }}
      >
        <nav
          style={{
            width: "100%",
            maxWidth: "1400px",
            margin: "0 auto",
            padding: "0 1.5rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "2rem",
          }}
          role="navigation"
          aria-label="Main navigation"
        >
          {/* Logo */}
          <a
            href="#home"
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: "14px",
              fontWeight: 700,
              color: "#FFFFFF",
              textDecoration: "none",
              whiteSpace: "nowrap",
              letterSpacing: "0.02em",
            }}
            aria-label="Go to top"
            onClick={() => setBrandReplay((previous) => previous + 1)}
          >
            <span style={{ color: "#00FF00" }}>&gt; </span>
            <ScrambleText text={personal.name.split(" ")[0].toLowerCase()} suffix="@portfolio" suffixColor="#555555" replayKey={brandReplay} />
            <span className="cursor-blink" />
          </a>

          {/* Desktop Nav Links */}
          <div
            className="hidden md:flex"
            style={{ alignItems: "center", gap: "0rem" }}
          >
            {navLinks.map((link) => {
              const isActive = activeId === link.href.replace("#", "");
              const label = cyberpunkNavLabels[link.label] || link.label;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: "11px",
                    fontWeight: isActive ? 700 : 400,
                    color: isActive ? "#00FF00" : "#555555",
                    padding: "0.5rem 0.75rem",
                    textDecoration: "none",
                    letterSpacing: "0.05em",
                    borderBottom: isActive ? "2px solid #00FF00" : "2px solid transparent",
                    transition: "all 0.1s steps(2)",
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLElement).style.color = "#FFFFFF";
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLElement).style.color = isActive ? "#00FF00" : "#555555";
                  }}
                >
                  {label}
                </a>
              );
            })}
          </div>

          {/* Right: Theme list + Minimal Winter Toggle + Mobile */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            {mounted && (
              <ThemeMenuControl
                theme={theme}
                setTheme={setTheme}
                isCyberpunk={true}
                open={isThemeMenuOpen}
                onToggle={() => setIsThemeMenuOpen((prev) => !prev)}
                onClose={() => setIsThemeMenuOpen(false)}
              />
            )}
            {mounted && <WinterModeToggle variant="cyberpunk" />}
            <button
              className="flex md:hidden"
              onClick={() => setMobileOpen(!mobileOpen)}
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: "12px",
                color: "#FFFFFF",
                background: "none",
                border: "1px solid #333333",
                padding: "0.4rem 0.6rem",
                cursor: "pointer",
              }}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </nav>

        {/* Cyberpunk Mobile Menu */}
        {mobileOpen && (
          <div
            style={{
              position: "fixed",
              top: "80px",
              right: 0,
              bottom: 0,
              width: "280px",
              background: "#000000",
              borderLeft: "1px solid #FFFFFF",
              padding: "1.5rem",
              display: "flex",
              flexDirection: "column",
              gap: "0.25rem",
              zIndex: 50,
            }}
          >
            {navLinks.map((link) => {
              const isActive = activeId === link.href.replace("#", "");
              const label = cyberpunkNavLabels[link.label] || link.label;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: "12px",
                    color: isActive ? "#00FF00" : "#666666",
                    padding: "0.75rem 1rem",
                    textDecoration: "none",
                    borderBottom: "1px solid #111111",
                    display: "block",
                  }}
                >
                  {label}
                </a>
              );
            })}
          </div>
        )}
      </header>
    );
  }

  /* ── Default (dark / light / liquid-glass / colobus) Navbar ── */
  return (
    <motion.header
      data-portfolio-navbar
      data-floating-nav={isFloating3D ? "3d" : "classic"}
      variants={navbarVariants}
      initial={false}
      animate="visible"
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
        isFloating3D
          ? "px-3 pt-3 sm:px-4 sm:pt-3.5 pointer-events-none"
          : scrolled
            ? "glass shadow-md"
            : "bg-transparent"
      )}
    >
      <nav
        ref={navLens}
        data-liquid-chrome
        className={cn(
          "mx-auto flex items-center justify-between gap-2 transition-all duration-300",
          isFloating3D
            ? cn(
                "pointer-events-auto max-w-[1216px] h-[62px] px-4 sm:px-5 rounded-[20px] border backdrop-blur-md",
                scrolled
                  ? "border-white/15 bg-[#080B10]/85 shadow-[0_14px_38px_rgba(0,0,0,0.52)]"
                  : "border-white/10 bg-[#0B0F14]/70 shadow-[0_8px_28px_rgba(0,0,0,0.34)]"
              )
            : "max-w-6xl px-4 sm:px-6 h-16"
        )}
        role="navigation"
        aria-label="Main navigation"
      >
        {/* Logo */}
        <a
          href="#home"
          className="inline-flex items-center gap-2 font-mono text-sm font-semibold tracking-tight transition-colors shrink-0"
          style={{ color: "var(--accent-primary)" }}
          aria-label="Go to top"
          onClick={() => setBrandReplay((previous) => previous + 1)}
        >
          {isFloating3D && (
            <TerminalIcon size={15} className="opacity-85 shrink-0" aria-hidden="true" />
          )}
          <span className="whitespace-nowrap">
            <ScrambleText text={personal.name.split(" ")[0].toLowerCase()} suffix="@portfolio" suffixColor="var(--text-muted)" replayKey={brandReplay} />
            <span className="cursor-blink" />
          </span>
        </a>

        {/* Desktop Nav */}
        <div className="portfolio-desktop-nav hidden md:flex items-center gap-1 lg:gap-2">
          {navLinks.map((link) => {
            const isActive = activeId === link.href.replace("#", "");
            return (
              <a
                key={link.href}
                href={link.href}
                aria-current={isActive ? "location" : undefined}
                className={cn(
                  "relative px-3 py-2 text-sm font-medium rounded-[var(--radius-sm)] transition-colors duration-200",
                  !isFloating3D && isActive
                    ? "bg-[var(--accent-primary-glow)]"
                    : "hover:bg-[var(--bg-surface-hover)]"
                )}
                style={{
                  color: isActive ? "var(--accent-text)" : "var(--text-secondary)",
                }}
              >
                {isFloating3D && isActive && (
                  <AnimatedBackgroundIndicator
                    layoutId="navbar-active-pill"
                    className="rounded-lg border border-[#8B5CF6]/35 bg-[#8B5CF6]/15"
                  />
                )}
                <span className="relative z-[1]">{link.label}</span>
              </a>
            );
          })}

          {/* Theme menu */}
          {mounted && (
            <ThemeMenuControl
              theme={theme}
              setTheme={setTheme}
              isCyberpunk={false}
              open={isThemeMenuOpen}
              onToggle={() => setIsThemeMenuOpen((prev) => !prev)}
              onClose={() => setIsThemeMenuOpen(false)}
            />
          )}

          {/* Minimal Frost & Snow icon toggle */}
          {mounted && (
            <WinterModeToggle
              variant={
                theme === "light"
                  ? "light"
                  : theme === "liquid-glass"
                  ? "liquid-glass"
                  : "default"
              }
            />
          )}

          {/* Optional 3D Mode button — Arun Dark only */}
          {mounted && theme === "dark" && <ThreeDModeButton />}
        </div>

        {/* Mobile Controls */}
        <div className="portfolio-mobile-controls flex md:hidden items-center gap-1">
          {mounted && (
            <ThemeMenuControl
              theme={theme}
              setTheme={setTheme}
              isCyberpunk={false}
              open={isThemeMenuOpen}
              onToggle={() => setIsThemeMenuOpen((prev) => !prev)}
              onClose={() => setIsThemeMenuOpen(false)}
            />
          )}
          {mounted && (
            <WinterModeToggle
              variant={
                theme === "light"
                  ? "light"
                  : theme === "liquid-glass"
                  ? "liquid-glass"
                  : "default"
              }
            />
          )}
          {mounted && theme === "dark" && <ThreeDModeButton compact />}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 rounded-[var(--radius-sm)]"
            style={{ color: "var(--text-primary)" }}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </nav>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="portfolio-mobile-backdrop fixed inset-0 top-16 bg-black/50 backdrop-blur-sm md:hidden"
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              variants={mobileMenuVariants}
              initial="closed"
              animate="open"
              exit="closed"
              data-liquid-chrome
              className="portfolio-mobile-drawer fixed top-16 right-0 bottom-0 w-72 md:hidden p-6 flex flex-col gap-2"
              style={{ background: "var(--bg-surface)", borderLeft: "1px solid var(--border-subtle)" }}
            >
              {mounted && (
                <ThemeMenuControl
                  theme={theme}
                  setTheme={setTheme}
                  isCyberpunk={false}
                  open={isThemeMenuOpen}
                  onToggle={() => setIsThemeMenuOpen((prev) => !prev)}
                  onClose={() => setIsThemeMenuOpen(false)}
                />
              )}
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "px-4 py-3 text-sm font-medium rounded-[var(--radius-sm)] transition-all",
                    activeId === link.href.replace("#", "")
                      ? "bg-[var(--accent-primary-glow)]"
                      : ""
                  )}
                  style={{
                    color:
                      activeId === link.href.replace("#", "")
                        ? "var(--accent-text)"
                        : "var(--text-secondary)",
                  }}
                >
                  {link.label}
                </a>
              ))}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
