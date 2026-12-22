"use client";

import { useId, useState } from "react";
import { useExperienceMode } from "@/hooks/useExperienceMode";
import { cn } from "@/lib/utils";
import { CrystalCubeIcon } from "./CrystalCubeIcon";

interface ThreeDModeButtonProps {
  /** Compact variant for narrow mobile headers; full accessible label always preserved. */
  compact?: boolean;
  className?: string;
}

/**
 * Option D — Premium Liquid Glass capsule button with a faceted crystal cube.
 * Rendered exclusively in Arun Dark theme immediately beside the Theme selector.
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
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#67E8F9] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0F14]",
        compact
          ? "h-9 px-2.5 gap-1.5 min-w-[68px]"
          : "h-9 px-3.5 gap-2 min-w-[122px]",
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
            ? "linear-gradient(90deg, transparent, rgba(167,139,250,0.85), rgba(103,232,249,0.78), transparent)"
            : "linear-gradient(90deg, transparent, rgba(255,255,255,0.42), transparent)",
        }}
      />

      <CrystalCubeIcon
        active={is3DActive}
        hovered={hovered}
        transitioning={isTransitioning}
        size={compact ? 18 : 20}
      />

      <span
        className={cn(
          "relative z-[1] whitespace-nowrap font-medium tracking-[-0.01em]",
          compact ? "text-[12px]" : "text-[13px]"
        )}
        style={{ color: is3DActive ? "#FFFFFF" : "#F1F5F9" }}
      >
        {compact ? "3D" : "3D Mode"}
      </span>

      {/* Mint-green active indicator (width slot always reserved to prevent layout shift) */}
      <span
        aria-hidden="true"
        className="relative z-[1] inline-flex h-2 w-2 shrink-0 items-center justify-center"
      >
        <span
          className="block h-[7px] w-[7px] rounded-full transition-all duration-300"
          style={{
            backgroundColor: "#5EEAD4",
            opacity: is3DActive ? 1 : 0,
            transform: is3DActive ? "scale(1)" : "scale(0.4)",
            boxShadow: is3DActive ? "0 0 8px rgba(94, 234, 212, 0.85)" : "none",
          }}
        />
      </span>

      <span id={descId} className="sr-only">
        {tooltip}
      </span>
    </button>
  );
}
