"use client";

import { useId, useState } from "react";
import { useExperienceMode } from "@/hooks/useExperienceMode";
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
 * Option B — Mini Pill Liquid Glass 3D Mode toggle with a faceted crystal cube.
 * Desktop visible capsule: 68 x 32px with subtle magnetic pull (max 2px).
 * Mobile compact variant: crystal icon with >= 44 x 44px interactive touch target.
 * Rendered exclusively in Arun Dark theme beside the Theme & Winter controls.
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
  const [hovered, setHovered] = useState(false);
  const descId = useId();

  if (!is3DAvailable) return null;

  const tooltip = is3DActive
    ? "Return to original website"
    : "Enable interactive 3D experience";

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
        data-transitioning={isTransitioning ? "true" : "false"}
        className={cn(
          "liquid-glass-3d-btn relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full select-none cursor-pointer",
          "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE] focus-visible:ring-offset-2 focus-visible:ring-offset-[#080B10]",
          compact
            ? "h-11 w-11 min-h-[44px] min-w-[44px]"
            : "h-8 w-[68px] px-2.5 gap-1.5",
          is3DActive ? "liquid-glass-3d-btn--active" : "liquid-glass-3d-btn--idle",
          className
        )}
      >
        {/* Travelling specular highlight sheen on hover */}
        <span aria-hidden="true" className="liquid-glass-3d-sheen" />

        {/* Top specular glass rim */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-2 top-0 h-px"
          style={{
            background: is3DActive
              ? "linear-gradient(90deg, transparent, rgba(167,139,250,0.88), rgba(34,211,238,0.82), transparent)"
              : "linear-gradient(90deg, transparent, rgba(203,213,225,0.42), transparent)",
          }}
        />

        <CrystalCubeIcon
          active={is3DActive}
          hovered={hovered}
          transitioning={isTransitioning}
          size={compact ? 18 : 16}
        />

        {!compact && (
          <span
            className="relative z-[1] whitespace-nowrap text-[11px] font-semibold tracking-[0.04em]"
            style={{ color: is3DActive ? "#F1F5F9" : "#CBD5E1" }}
          >
            3D
          </span>
        )}

        <span id={descId} className="sr-only">
          {tooltip}
        </span>
      </button>
    </MagneticButton>
  );
}
