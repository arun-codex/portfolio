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
import {
  ALL_THEME_IDS,
  THEME_EXPERIENCE_REGISTRY,
} from "@/lib/experience/theme-registry";
import type { Theme } from "@/hooks/useTheme";
import { navLinks, personal } from "@/data/personal";
import { cn } from "@/lib/utils";
import { ScrambleText } from "@/components/ui/ScrambleText";
import {
  Menu,
  X,
  ChevronDown,
  Check,
  Terminal as TerminalIcon,
  Sun,
  Moon,
} from "lucide-react";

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

const cyberpunkNavLabels: Record<string, string> = {
  Home: "01_HOME",
  About: "02_ABOUT",
  Skills: "03_SKILLS",
  Projects: "04_PROJECTS",
  Certifications: "05_CERTS",
  Resume: "06_RESUME",
  Contact: "07_CONTACT",
};

const terminalNavLabels: Record<string, string> = {
  Home: "~/home",
  About: "~/about",
  Skills: "~/skills",
  Projects: "~/projects",
  Certifications: "~/certs",
  Resume: "~/resume",
  Contact: "~/contact",
};

function ThemeMenuControl({
  theme,
  setTheme,
  terminalAppearance,
  onToggleTerminalAppearance,
  isCyberpunk,
  open,
  onToggle,
  onClose,
}: {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  terminalAppearance: "dark" | "light";
  onToggleTerminalAppearance: () => void;
  isCyberpunk: boolean;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
}) {
  const isLiquidGlass = theme === "liquid-glass";
  const isTerminal = theme === "terminal";
  const popoverLens = useLiquidRefraction<HTMLDivElement>(isLiquidGlass && open);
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
    ? "border border-[#00FF00] bg-black"
    : isLiquidGlass
    ? "liquid-theme-menu border border-[var(--border-subtle)] bg-[var(--bg-glass)] text-[var(--text-primary)]"
    : isTerminal
    ? "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
    : "border border-[var(--border-subtle)] bg-[var(--bg-glass)]";

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={onToggle}
        className={cn(
          "flex h-9 items-center gap-1.5 rounded-[var(--radius-sm)] px-3 text-sm transition-all duration-200 cursor-pointer",
          isCyberpunk
            ? "border border-[#333333] bg-black text-white hover:border-[#00FF00]"
            : isLiquidGlass
            ? "liquid-theme-toggle border border-[var(--border-subtle)] bg-[var(--bg-glass)] hover:bg-[var(--bg-surface-hover)]"
            : "border border-[var(--border-subtle)] bg-[var(--bg-glass)] hover:bg-[var(--bg-surface-hover)]"
        )}
        style={{
          color: isCyberpunk
            ? "#FFFFFF"
            : isLiquidGlass || isTerminal
            ? "var(--accent-primary)"
            : "var(--text-secondary)",
        }}
        aria-haspopup="menu"
        aria-expanded={open}
        data-theme-menu-button
      >
        <span
          className={cn(
            "text-xs font-medium",
            (isCyberpunk || isTerminal) && "font-mono uppercase tracking-[0.06em]"
          )}
        >
          Theme
        </span>
        <ChevronDown
          size={13}
          className={cn("transition-transform duration-200", open && "rotate-180")}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            ref={popoverLens}
            data-liquid-chrome
            data-theme-menu-popover
            role="menu"
            aria-label="Theme selector"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className={cn(
              "absolute right-0 top-full z-[100] mt-2 w-[264px] max-w-[calc(100vw-24px)] rounded-[var(--radius-md)] p-2 shadow-2xl backdrop-blur-xl",
              panelClass,
              (isCyberpunk || isTerminal) && "font-mono"
            )}
          >
            <div
              className="px-2 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em]"
              style={{
                color: isCyberpunk ? "#00FF00" : "var(--text-muted)",
              }}
            >
              Select Theme Experience
            </div>

            <div className="flex flex-col gap-1">
              {ALL_THEME_IDS.map((id) => {
                const cfg = THEME_EXPERIENCE_REGISTRY[id];
                const isActive = theme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={isActive}
                    onClick={() => {
                      setTheme(id);
                      safeStorageSet("local", "arun-terminal-active", "false");
                      onClose();
                    }}
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-[var(--radius-sm)] px-2.5 py-2 text-left transition-colors duration-150 cursor-pointer",
                      isActive ? "bg-[var(--accent-primary-glow)]" : "hover:bg-[var(--bg-surface-hover)]"
                    )}
                    style={{
                      border: `1px solid ${
                        isActive ? "var(--border-accent, var(--accent-primary))" : "transparent"
                      }`,
                    }}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      {/* Lightweight CSS mini theme preview (zero WebGL contexts) */}
                      <span
                        aria-hidden="true"
                        className="relative flex h-6 w-8 shrink-0 items-center justify-center overflow-hidden rounded-[4px]"
                        style={{
                          background: cfg.bgPreview,
                          border: `1px solid ${cfg.borderPreview}`,
                        }}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{
                            background: cfg.accentPrimary,
                            boxShadow: `0 0 6px ${cfg.accentSecondary}`,
                          }}
                        />
                      </span>
                      <span className="min-w-0">
                        <span
                          className="block truncate text-xs font-semibold"
                          style={{ color: isActive ? "var(--accent-text, var(--accent-primary))" : "var(--text-primary)" }}
                        >
                          {cfg.name}
                        </span>
                        <span
                          className="block truncate text-[10px]"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {cfg.description}
                        </span>
                      </span>
                    </span>

                    {isActive && (
                      <Check
                        size={14}
                        className="shrink-0"
                        style={{ color: "var(--accent-primary)" }}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Independent Terminal Dark / Light Appearance toggle */}
            {isTerminal && (
              <div
                className="mt-2 border-t pt-2"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                <button
                  type="button"
                  onClick={onToggleTerminalAppearance}
                  className="flex w-full items-center justify-between rounded-[var(--radius-sm)] px-2.5 py-2 text-xs transition-colors hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                  style={{ color: "var(--text-secondary)" }}
                  aria-pressed={terminalAppearance === "light"}
                >
                  <span className="flex items-center gap-2 font-medium">
                    {terminalAppearance === "light" ? <Sun size={13} /> : <Moon size={13} />}
                    Terminal Surface
                  </span>
                  <span
                    className="text-[10px] font-semibold uppercase tracking-wider"
                    style={{ color: "var(--accent-primary)" }}
                  >
                    {terminalAppearance === "light" ? "Light" : "Dark"}
                  </span>
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Navbar() {
  const [brandReplay, setBrandReplay] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState(false);
  const [terminalAppearance, setTerminalAppearance] = useState<"dark" | "light">("dark");

  const activeId = useScrollSpy(sectionIds);
  const { theme, setTheme, mounted } = useThemeContext();
  const { is3DActive } = useExperienceMode();

  const isCyberpunk = theme === "cyberpunk";
  const isTerminal = theme === "terminal";
  const isLight = theme === "light";
  const isColobus = theme === "colobus";
  const isFloating3D = is3DActive && !isCyberpunk;
  const navLens = useLiquidRefraction<HTMLElement>(theme === "liquid-glass");

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const savedMode = safeStorageGet("local", "arun-terminal-mode");
      if (savedMode === "light" || savedMode === "dark") {
        setTerminalAppearance(savedMode);
      }
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (theme === "terminal") {
      document.documentElement.setAttribute("data-terminal-appearance", terminalAppearance);
    } else {
      document.documentElement.removeAttribute("data-terminal-appearance");
    }
  }, [terminalAppearance, theme]);

  const toggleTerminalAppearance = () => {
    setTerminalAppearance((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      safeStorageSet("local", "arun-terminal-mode", next);
      return next;
    });
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const winterVariant = isCyberpunk
    ? "cyberpunk"
    : isLight
    ? "light"
    : theme === "liquid-glass"
    ? "liquid-glass"
    : isTerminal
    ? terminalAppearance === "light"
      ? "light"
      : "terminal"
    : "default";

  /* ── Cyberpunk Angular Command Bar ── */
  if (isCyberpunk) {
    return (
      <header
        data-portfolio-navbar
        data-nav-theme="cyberpunk"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 50,
          height: "68px",
          background: "#000000",
          borderBottom: "1px solid #00FF00",
          display: "flex",
          alignItems: "center",
        }}
      >
        <nav
          style={{
            width: "100%",
            maxWidth: "1280px",
            margin: "0 auto",
            padding: "0 1.25rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "1rem",
          }}
          role="navigation"
          aria-label="Main navigation"
        >
          <a
            href="#home"
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: "13px",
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
            <ScrambleText
              text={personal.name.split(" ")[0].toLowerCase()}
              suffix="@portfolio"
              suffixColor="#555555"
              replayKey={brandReplay}
            />
            <span className="cursor-blink" />
          </a>

          <div className="hidden lg:flex items-center gap-0.5">
            {navLinks.map((link) => {
              const isActive = activeId === link.href.replace("#", "");
              const label = cyberpunkNavLabels[link.label] || link.label;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? "location" : undefined}
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: "11px",
                    fontWeight: isActive ? 700 : 400,
                    color: isActive ? "#00FF00" : "#888888",
                    padding: "0.45rem 0.65rem",
                    textDecoration: "none",
                    letterSpacing: "0.04em",
                    borderBottom: isActive ? "2px solid #00FF00" : "2px solid transparent",
                  }}
                >
                  {label}
                </a>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {mounted && (
              <ThemeMenuControl
                theme={theme}
                setTheme={setTheme}
                terminalAppearance={terminalAppearance}
                onToggleTerminalAppearance={toggleTerminalAppearance}
                isCyberpunk={true}
                open={isThemeMenuOpen}
                onToggle={() => setIsThemeMenuOpen((prev) => !prev)}
                onClose={() => setIsThemeMenuOpen(false)}
              />
            )}
            {mounted && <WinterModeToggle variant="cyberpunk" />}
            {mounted && <ThreeDModeButton compact={false} className="hidden sm:inline-flex" />}
            {mounted && <ThreeDModeButton compact className="sm:hidden" />}
            <button
              type="button"
              className="flex lg:hidden p-2 border border-[#333333] text-white cursor-pointer"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </nav>

        {mobileOpen && (
          <div className="fixed top-[68px] right-0 bottom-0 w-72 bg-black border-l border-[#00FF00] p-5 flex flex-col gap-1 z-50 lg:hidden">
            {navLinks.map((link) => {
              const isActive = activeId === link.href.replace("#", "");
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="font-mono text-xs px-3 py-3 border-b border-[#111111]"
                  style={{ color: isActive ? "#00FF00" : "#AAAAAA" }}
                >
                  {cyberpunkNavLabels[link.label] || link.label}
                </a>
              );
            })}
          </div>
        )}
      </header>
    );
  }

  /* ── Unified Multi-Theme Navbar (Dark, Light, Colobus, Liquid Glass, Terminal) ── */
  const floatingNavClasses = isTerminal
    ? "border border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 shadow-lg rounded-[8px]"
    : isLight
    ? "border border-slate-200/80 bg-white/90 shadow-[0_10px_30px_rgba(15,23,42,0.08)] rounded-[18px]"
    : isColobus
    ? "border border-[#D4AF37]/50 bg-[#FEFDEF]/95 shadow-[0_8px_24px_rgba(0,96,74,0.1)] rounded-[6px]"
    : theme === "liquid-glass"
    ? "border border-[var(--border-subtle)] bg-[var(--bg-glass)] shadow-[0_10px_30px_rgba(139,94,60,0.1)] rounded-[20px]"
    : scrolled
    ? "border-white/15 bg-[#080B10]/85 shadow-[0_14px_38px_rgba(0,0,0,0.52)] rounded-[20px]"
    : "border-white/10 bg-[#0B0F14]/70 shadow-[0_8px_28px_rgba(0,0,0,0.34)] rounded-[20px]";

  return (
    <motion.header
      data-portfolio-navbar
      data-nav-theme={theme}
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
            : isTerminal
              ? "border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95"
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
                "pointer-events-auto max-w-[1216px] h-[62px] px-4 sm:px-5 border backdrop-blur-md",
                floatingNavClasses
              )
            : "max-w-[1240px] px-4 sm:px-6 h-16"
        )}
        role="navigation"
        aria-label="Main navigation"
      >
        {/* Left: Brand Logo */}
        <a
          href="#home"
          className="inline-flex items-center gap-2 font-mono text-sm font-semibold tracking-tight transition-colors shrink-0"
          style={{ color: "var(--accent-primary)" }}
          aria-label="Go to top"
          onClick={() => setBrandReplay((previous) => previous + 1)}
        >
          {(isFloating3D || isTerminal) && (
            <TerminalIcon size={15} className="opacity-85 shrink-0" aria-hidden="true" />
          )}
          <span className="whitespace-nowrap">
            <ScrambleText
              text={personal.name.split(" ")[0].toLowerCase()}
              suffix={isTerminal ? "@workstation" : "@portfolio"}
              suffixColor="var(--text-muted)"
              replayKey={brandReplay}
            />
            <span className="cursor-blink" />
          </span>
        </a>

        {/* Center: Desktop Navigation Links */}
        <div className="portfolio-desktop-nav hidden lg:flex items-center gap-1">
          {navLinks.map((link) => {
            const isActive = activeId === link.href.replace("#", "");
            const label = isTerminal ? terminalNavLabels[link.label] || link.label : link.label;
            return (
              <a
                key={link.href}
                href={link.href}
                aria-current={isActive ? "location" : undefined}
                className={cn(
                  "relative px-3 py-2 font-medium rounded-[var(--radius-sm)] transition-colors duration-200",
                  isTerminal ? "font-mono text-xs" : "text-sm",
                  !isFloating3D && isActive
                    ? "bg-[var(--accent-primary-glow)]"
                    : "hover:bg-[var(--bg-surface-hover)]"
                )}
                style={{
                  color: isActive ? "var(--accent-text, var(--accent-primary))" : "var(--text-secondary)",
                }}
              >
                {isFloating3D && isActive && (
                  <AnimatedBackgroundIndicator
                    layoutId="navbar-active-pill"
                    className={cn(
                      isColobus
                        ? "rounded-none border-b-2 border-[#00604A] bg-[#00604A]/10"
                        : isTerminal
                        ? "rounded-[4px] border border-[var(--border-accent)] bg-[var(--accent-primary-glow)]"
                        : "rounded-lg border border-[var(--accent-primary)]/35 bg-[var(--accent-primary-glow)]"
                    )}
                  />
                )}
                <span className="relative z-[1] whitespace-nowrap">{label}</span>
              </a>
            );
          })}
        </div>

        {/* Right: Theme selector + Winter toggle + Universal 3D Mini Pill */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {mounted && (
            <ThemeMenuControl
              theme={theme}
              setTheme={setTheme}
              terminalAppearance={terminalAppearance}
              onToggleTerminalAppearance={toggleTerminalAppearance}
              isCyberpunk={false}
              open={isThemeMenuOpen}
              onToggle={() => setIsThemeMenuOpen((prev) => !prev)}
              onClose={() => setIsThemeMenuOpen(false)}
            />
          )}

          {mounted && <WinterModeToggle variant={winterVariant} />}

          {/* Universal 3D Mode button — available on ALL 6 themes */}
          {mounted && (
            <>
              <ThreeDModeButton className="hidden sm:inline-flex" />
              <ThreeDModeButton compact className="sm:hidden" />
            </>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="flex lg:hidden p-2 rounded-[var(--radius-sm)] cursor-pointer"
            style={{ color: "var(--text-primary)" }}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </nav>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="portfolio-mobile-backdrop fixed inset-0 top-16 bg-black/50 backdrop-blur-sm lg:hidden"
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              variants={mobileMenuVariants}
              initial="closed"
              animate="open"
              exit="closed"
              data-liquid-chrome
              className="portfolio-mobile-drawer fixed top-16 right-0 bottom-0 w-72 lg:hidden p-6 flex flex-col gap-2 overflow-y-auto"
              style={{
                background: "var(--bg-surface)",
                borderLeft: "1px solid var(--border-subtle)",
              }}
            >
              {navLinks.map((link) => {
                const isActive = activeId === link.href.replace("#", "");
                const label = isTerminal ? terminalNavLabels[link.label] || link.label : link.label;
                return (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "px-4 py-3 text-sm font-medium rounded-[var(--radius-sm)] transition-all",
                      isTerminal && "font-mono",
                      isActive ? "bg-[var(--accent-primary-glow)]" : ""
                    )}
                    style={{
                      color: isActive ? "var(--accent-text, var(--accent-primary))" : "var(--text-secondary)",
                    }}
                  >
                    {label}
                  </a>
                );
              })}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
