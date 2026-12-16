"use client";

import { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { navbarVariants, mobileMenuVariants } from "@/lib/animations";
import { useScrollSpy } from "@/hooks/useScrollSpy";
import { useThemeContext } from "@/components/providers/ThemeProvider";
import { navLinks, personal } from "@/data/personal";
import { cn } from "@/lib/utils";
import { Menu, X, ChevronDown, Snowflake, ExternalLink } from "lucide-react";
import { WINTER_MODE_EVENT, WINTER_MODE_STORAGE_KEY } from "@/components/SnowEffect";

const PacketSnake = dynamic(
  () => import("@/components/games/packet-snake/PacketSnake").then((m) => m.PacketSnake),
  { ssr: false }
);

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
  const [winterMode, setWinterMode] = useState(true);
  const [showMithleshSite, setShowMithleshSite] = useState(true);
  const [terminalThemeOpen, setTerminalThemeOpen] = useState(false);
  const [showPacketSnake, setShowPacketSnake] = useState(false);

  useEffect(() => {
    if (showMithleshSite) {
      document.documentElement.dataset.arunTerminal = "true";
    } else {
      delete document.documentElement.dataset.arunTerminal;
    }
    return () => {
      delete document.documentElement.dataset.arunTerminal;
    };
  }, [showMithleshSite]);

  useEffect(() => {
    const saved = window.localStorage.getItem(WINTER_MODE_STORAGE_KEY);
    if (saved !== null) {
      setWinterMode(saved === "true");
    }
  }, []);

  const toggleWinterMode = () => {
    setWinterMode((prev) => {
      const next = !prev;
      window.localStorage.setItem(WINTER_MODE_STORAGE_KEY, String(next));
      window.dispatchEvent(new CustomEvent(WINTER_MODE_EVENT, { detail: next }));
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
    ? "border border-white/15 bg-[#07111f]/95 shadow-[0_16px_40px_rgba(0,0,0,0.4),0_0_20px_rgba(93,220,255,0.15)] text-[#f4f8ff]"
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
            ? "border border-white/20 bg-white/5 text-[#f4f8ff] hover:bg-white/10 hover:border-cyan-400/40"
            : "border border-[var(--border-subtle)] bg-[var(--bg-glass)] hover:bg-[var(--bg-surface-hover)]"
        )}
        style={{ color: isCyberpunk ? "#FFFFFF" : isLiquidGlass ? "#f4f8ff" : "var(--text-secondary)" }}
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
                isCyberpunk ? "text-[#FFFFFF]" : isLiquidGlass ? "text-cyan-300" : "text-[var(--text-muted)]"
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
                          ? "rgba(93, 220, 255, 0.16)"
                          : "var(--accent-primary)"
                        : "transparent",
                      color: isActive
                        ? isCyberpunk
                          ? "#000000"
                          : isLiquidGlass
                          ? "#5DDCFF"
                          : "#ffffff"
                        : isCyberpunk
                        ? "#FFFFFF"
                        : "var(--text-secondary)",
                      border: `1px solid ${
                        isActive
                          ? isCyberpunk
                            ? "#00FF00"
                            : isLiquidGlass
                            ? "rgba(93, 220, 255, 0.45)"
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
                            ? "#5DDCFF"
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
            <div
              className="mt-2 border-t pt-2"
              style={{
                borderColor: isCyberpunk ? "#333333" : "var(--border-subtle)",
              }}
            >
              <button
                type="button"
                onClick={toggleWinterMode}
                aria-pressed={winterMode}
                className={cn(
                  "flex w-full items-center justify-between rounded-[var(--radius-sm)] px-3 py-2 text-sm transition-all duration-200",
                  isCyberpunk && "text-[11px] uppercase tracking-[0.08em]"
                )}
                style={{
                  background: winterMode
                    ? isCyberpunk
                      ? "#00FF00"
                      : isLiquidGlass
                      ? "rgba(93, 220, 255, 0.16)"
                      : "var(--accent-primary)"
                    : "transparent",
                  color: winterMode
                    ? isCyberpunk
                      ? "#000000"
                      : isLiquidGlass
                      ? "#5DDCFF"
                      : "#ffffff"
                    : isCyberpunk
                    ? "#FFFFFF"
                    : "var(--text-secondary)",
                  border: `1px solid ${
                    winterMode
                      ? isCyberpunk
                        ? "#00FF00"
                        : isLiquidGlass
                        ? "rgba(93, 220, 255, 0.45)"
                        : "var(--accent-primary)"
                      : isCyberpunk
                      ? "#333333"
                      : "transparent"
                  }`,
                }}
              >
                <span className="flex items-center gap-1.5 font-medium">
                  <Snowflake className="h-3.5 w-3.5" aria-hidden="true" />
                  Winter Mode
                </span>
                <span
                  className="text-[11px] uppercase tracking-[0.16em]"
                  style={{
                    color: winterMode
                      ? isCyberpunk
                        ? "#000000"
                        : isLiquidGlass
                        ? "#5DDCFF"
                        : "#ffffff"
                      : isCyberpunk
                      ? "#888888"
                      : "var(--text-muted)",
                  }}
                >
                  {winterMode ? "On" : "Off"}
                </span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {showMithleshSite && (
        <div className="fixed inset-0 z-[200] bg-black">
          <div className="fixed bottom-5 left-5 z-[210] font-mono">
            {terminalThemeOpen && (
              <div className="mb-2 w-[210px] rounded-[var(--radius-md)] border border-[#00ff88]/30 bg-[#050807]/95 p-2 shadow-2xl backdrop-blur-md">
                <div className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#00ff88]/70">
                  Switch Theme
                </div>
                <div className="flex flex-col gap-1">
                  {themeOptions.map((option) => (
                    <button
                      key={option.key}
                      type="button"
                      onClick={() => {
                        setTheme(option.key);
                        setTerminalThemeOpen(false);
                        setShowMithleshSite(false);
                      }}
                      className="flex items-center justify-between rounded-[var(--radius-sm)] px-3 py-2 text-xs text-white/85 transition hover:bg-[#00ff88]/15 hover:text-[#00ff88]"
                    >
                      <span className="flex items-center gap-1.5 font-medium">
                        <span aria-hidden="true">{option.icon}</span>
                        {option.label}
                      </span>
                      <span className="text-[10px] uppercase tracking-wider text-white/40">
                        Select
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTerminalThemeOpen((prev) => !prev)}
                aria-expanded={terminalThemeOpen}
                className="flex items-center gap-2 rounded-full border border-[#00ff88]/40 bg-[#050807]/90 px-3.5 py-2 text-xs font-medium text-[#00ff88] shadow-lg backdrop-blur-md transition hover:bg-[#00ff88]/15"
              >
                <span>Theme: Arun Terminal</span>
                <ChevronDown
                  size={14}
                  className={cn("transition-transform", !terminalThemeOpen && "rotate-180")}
                />
              </button>
              <button
                type="button"
                onClick={() => setShowPacketSnake(true)}
                className="flex items-center gap-1.5 rounded-full border border-[#00ff88]/40 bg-[#050807]/90 px-3.5 py-2 text-xs font-medium text-[#00ff88] shadow-lg backdrop-blur-md transition hover:bg-[#00ff88]/15"
              >
                <span>🐍 Packet Snake 2.0</span>
              </button>
              <Link
                href="/terminal"
                className="flex items-center gap-1.5 rounded-full border border-[#00ff88]/40 bg-[#050807]/90 px-3.5 py-2 text-xs font-medium text-[#00ff88] shadow-lg backdrop-blur-md transition hover:bg-[#00ff88]/15"
              >
                <span>🐧 Real Linux Lab</span>
              </Link>
            </div>
          </div>
          {showPacketSnake && (
            <div className="fixed inset-0 z-[215] flex items-center justify-center overflow-auto bg-black/85 p-4 backdrop-blur-sm">
              <div className="relative w-full max-w-4xl">
                <button
                  type="button"
                  onClick={() => setShowPacketSnake(false)}
                  aria-label="Close Packet Snake"
                  className="mb-2 ml-auto flex items-center gap-1.5 rounded-full border border-[#00ff88]/40 bg-[#050807] px-3 py-1 font-mono text-xs text-[#00ff88] hover:bg-[#00ff88]/15"
                >
                  <X className="h-3.5 w-3.5" /> Close Game
                </button>
                <PacketSnake />
              </div>
            </div>
          )}
          <iframe
            src="/mithlesh-portfolio/index.html"
            title="Arun Kumar Portfolio"
            className="h-full w-full border-0"
          />
        </div>
      )}
    </div>
  );
}

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState(false);
  const activeId = useScrollSpy(sectionIds);
  const { theme, setTheme, mounted } = useThemeContext();
  const isCyberpunk = theme === "cyberpunk";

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
          >
            <span style={{ color: "#00FF00" }}>&gt; </span>
            {personal.name.split(" ")[0].toLowerCase()}
            <span style={{ color: "#555555" }}>@portfolio</span>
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

          {/* Right: Theme list + Mobile */}
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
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

  /* ── Default (dark / light) Navbar ── */
  return (
    <motion.header
      variants={navbarVariants}
      initial={false}
      animate="visible"
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
        scrolled
          ? "glass shadow-md"
          : "bg-transparent"
      )}
    >
      <nav
        className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between"
        role="navigation"
        aria-label="Main navigation"
      >
        {/* Logo */}
        <a
          href="#home"
          className="font-mono text-sm font-semibold tracking-tight transition-colors"
          style={{ color: "var(--accent-primary)" }}
          aria-label="Go to top"
        >
          {personal.name.split(" ")[0].toLowerCase()}
          <span style={{ color: "var(--text-muted)" }}>@portfolio</span>
          <span className="cursor-blink" />
        </a>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-3">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className={cn(
                "px-3 py-2 text-sm font-medium rounded-[var(--radius-sm)] transition-all duration-200",
                activeId === link.href.replace("#", "")
                  ? "bg-[var(--accent-primary-glow)]"
                  : "hover:bg-[var(--bg-surface-hover)]"
              )}
              style={{
                color:
                  activeId === link.href.replace("#", "")
                    ? "var(--accent-primary)"
                    : "var(--text-secondary)",
              }}
            >
              {link.label}
            </a>
          ))}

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
        </div>

        {/* Mobile Controls */}
        <div className="flex md:hidden items-center gap-2">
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
              className="fixed inset-0 top-16 bg-black/50 backdrop-blur-sm md:hidden"
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              variants={mobileMenuVariants}
              initial="closed"
              animate="open"
              exit="closed"
              className="fixed top-16 right-0 bottom-0 w-72 md:hidden p-6 flex flex-col gap-2"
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
                        ? "var(--accent-primary)"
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
