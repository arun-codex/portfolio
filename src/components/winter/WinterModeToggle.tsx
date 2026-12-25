"use client";

import { Snowflake } from "lucide-react";
import { useState } from "react";
import { useWinterMode } from "@/hooks/useWinterMode";
import { cn } from "@/lib/utils";

interface WinterModeToggleProps {
  variant?: "default" | "light" | "cyberpunk" | "liquid-glass" | "terminal";
  className?: string;
}

/**
 * Design A — Minimal Frost & Snow toggle.
 * Pure native button with Lucide Snowflake icon (~18px visual, 44px touch target),
 * transparent background, zero labels, zero pill chrome, subtle one-shot rotation on enable.
 */
export function WinterModeToggle({
  variant = "default",
  className,
}: WinterModeToggleProps) {
  const { enabled, toggle } = useWinterMode();
  const [pulseKey, setPulseKey] = useState(0);

  const handleClick = () => {
    if (!enabled) setPulseKey((k) => k + 1);
    toggle();
  };

  const colorClass = enabled
    ? variant === "light" || variant === "liquid-glass"
      ? "text-[#0369A1]"
      : variant === "cyberpunk"
      ? "text-[#7DD3FC]"
      : variant === "terminal"
      ? "text-[#38BDF8]"
      : "text-[#93C5FD]"
    : variant === "light" || variant === "liquid-glass"
    ? "text-[#475569] hover:text-[#0F172A]"
    : variant === "cyberpunk"
    ? "text-[#CBD5E1] hover:text-white"
    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]";

  const focusRingClass =
    variant === "light" || variant === "liquid-glass"
      ? "focus-visible:ring-[#0369A1] focus-visible:ring-offset-white"
      : variant === "cyberpunk"
      ? "focus-visible:ring-[#7DD3FC] focus-visible:ring-offset-black"
      : "focus-visible:ring-[#93C5FD] focus-visible:ring-offset-[#0B0F14]";

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label="Winter mode"
      aria-pressed={enabled}
      title={enabled ? "Disable winter mode" : "Enable winter mode"}
      data-winter-mode-toggle="true"
      className={cn(
        "relative inline-flex h-11 w-8 sm:w-11 shrink-0 items-center justify-center rounded-full bg-transparent transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 cursor-pointer",
        colorClass,
        focusRingClass,
        className
      )}
    >
      <Snowflake
        key={pulseKey}
        size={18}
        strokeWidth={enabled ? 2.1 : 1.75}
        aria-hidden="true"
        className={cn(
          "transition-transform duration-300",
          enabled && "winter-icon-activate"
        )}
      />
    </button>
  );
}
