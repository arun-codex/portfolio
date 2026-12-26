"use client";

import { useId, useState } from "react";
import { useExperienceMode } from "@/hooks/useExperienceMode";
import { useThemeContext } from "@/components/providers/ThemeProvider";
import { MagneticButton } from "@/components/motion/MagneticButton";
import { INTERACTION_LIMITS_V3 } from "@/lib/motion/config";
import { cn } from "@/lib/utils";
import { CrystalCubeIcon } from "./CrystalCubeIcon";

interface ThreeDModeButtonProps {
  /** Compact variant for narrow mobile headers; full accessible label always preserved. */
  compact?: boolean;
  className?: string;
}

/**
 * Option B — Universal Mini Pill 3D Mode toggle.
 * Desktop visible capsule: 68 x 32px with subtle magnetic pull (max 2px).
 * Mobile compact variant: >= 44 x 44px touch target.
 * Available across ALL 6 themes with theme-specific styling.
 */
export function ThreeDModeButton({
  compact = false,
  className,
}: ThreeDModeButtonProps) {
  const {
    is3DAvailable,
    is3DActive,
    isTransitioning,
    toggle3D,
  } = useExperienceMode();
  const { theme } = useThemeContext();
  const [hovered, setHovered] = useState(false);
  const descId = useId();

  if (!is3DAvailable) return null;

  const tooltip = is3DActive
    ? "Return to original website"
    : "Enable interactive 3D experience";

  const isLight = theme === "light";
  const isCyberpunk = theme === "cyberpunk";
  const isColobus = theme === "colobus";
  const isLiquidGlass = theme === "liquid-glass";
  const isTerminal = theme === "terminal";

  const variantStyle: React.CSSProperties | undefined = isCyberpunk
    ? {
        borderRadius: "0px",
        background: is3DActive ? "rgba(0, 255, 0, 0.16)" : "#000000",
        border: `1px solid ${is3DActive ? "#00FF00" : "#333333"}`,
        color: is3DActive ? "#00FF00" : "#FFFFFF",
        boxShadow: is3DActive ? "0 0 12px rgba(0, 255, 0, 0.25)" : "none",
        fontFamily: "'JetBrains Mono', monospace",
      }
    : isTerminal
    ? {
        borderRadius: "6px",
        background: is3DActive ? "rgba(69, 249, 154, 0.16)" : "var(--bg-surface)",
        border: `1px solid ${is3DActive ? "var(--accent-primary)" : "var(--border-subtle)"}`,
        color: is3DActive ? "var(--accent-primary)" : "var(--text-secondary)",
        fontFamily: "'JetBrains Mono', monospace",
      }
    : isLight
    ? {
        background: is3DActive
          ? "linear-gradient(135deg, rgba(109,40,217,0.12), rgba(2,132,199,0.1))"
          : "rgba(255, 255, 255, 0.9)",
        border: `1px solid ${is3DActive ? "rgba(109,40,217,0.45)" : "rgba(15,23,42,0.14)"}`,
        color: is3DActive ? "#5B21B6" : "#334155",
        boxShadow: is3DActive
          ? "0 4px 12px rgba(109, 40, 217, 0.15)"
          : "0 2px 6px rgba(15, 23, 42, 0.06)",
      }
    : isColobus
    ? {
        borderRadius: "0px",
        background: is3DActive ? "#00604A" : "#EEEDD9",
        border: `1px solid ${is3DActive ? "#D4AF37" : "rgba(0,96,74,0.28)"}`,
        color: is3DActive ? "#FEFDEF" : "#2C2C2C",
      }
    : isLiquidGlass
    ? {
        background: is3DActive
          ? "linear-gradient(135deg, rgba(139,94,60,0.22), rgba(200,169,138,0.2))"
          : "rgba(255,255,255,0.45)",
        border: `1px solid ${is3DActive ? "rgba(139,94,60,0.55)" : "rgba(139,94,60,0.25)"}`,
        color: is3DActive ? "#5C3A21" : "#4A3728",
      }
    : undefined;

  const textColor = variantStyle?.color ?? (is3DActive ? "#F1F5F9" : "#CBD5E1");

  return (
    <MagneticButton
      enabled={!compact}
      maxPx={INTERACTION_LIMITS_V3.magneticButtonMaxPx}
      className="inline-flex shrink-0 items-center justify-center"
    >
      <button
        type="button"
        onClick={toggle3D}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        aria-pressed={is3DActive}
        aria-label="3D Mode"
        aria-describedby={descId}
        title={tooltip}
        data-three-d-mode-button
        data-mode={is3DActive ? "3d" : "classic"}
        data-theme-variant={theme}
        data-transitioning={isTransitioning ? "true" : "false"}
        style={variantStyle}
        className={cn(
          "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full select-none cursor-pointer transition-all duration-200",
          "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE] focus-visible:ring-offset-2",
          theme === "dark" && "liquid-glass-3d-btn focus-visible:ring-offset-[#080B10]",
          theme === "dark" && (is3DActive ? "liquid-glass-3d-btn--active" : "liquid-glass-3d-btn--idle"),
          compact
            ? "h-11 w-11 min-h-[44px] min-w-[44px]"
            : "h-8 w-[68px] px-2.5 gap-1.5",
          className
        )}
      >
        {theme === "dark" && (
          <>
            <span aria-hidden="true" className="liquid-glass-3d-sheen" />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-2 top-0 h-px"
              style={{
                background: is3DActive
                  ? "linear-gradient(90deg, transparent, rgba(167,139,250,0.88), rgba(34,211,238,0.82), transparent)"
                  : "linear-gradient(90deg, transparent, rgba(203,213,225,0.42), transparent)",
              }}
            />
          </>
        )}

        <CrystalCubeIcon
          active={is3DActive}
          hovered={hovered}
          transitioning={isTransitioning}
          size={compact ? 18 : 16}
        />

        {!compact && (
          <span
            className="relative z-[1] whitespace-nowrap text-[11px] font-semibold tracking-[0.04em]"
            style={{ color: textColor }}
          >
            {isTerminal ? "[3D]" : "3D"}
          </span>
        )}

        <span id={descId} className="sr-only">
          {tooltip}
        </span>
      </button>
    </MagneticButton>
  );
}
