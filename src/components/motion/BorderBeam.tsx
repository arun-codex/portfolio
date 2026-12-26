"use client";

import { cn } from "@/lib/utils";

interface BorderBeamProps {
  active?: boolean;
  className?: string;
  durationSec?: number;
}

/**
 * Magic UI–inspired selective border beam.
 * Renders only when `active` is true (never permanent on every card).
 */
export function BorderBeam({
  active = false,
  className,
  durationSec = 4.5,
}: BorderBeamProps) {
  if (!active) return null;

  return (
    <span
      aria-hidden="true"
      className={cn(
        "arunx-border-beam pointer-events-none absolute inset-0 rounded-[inherit]",
        className
      )}
      style={
        {
          "--beam-duration": `${durationSec}s`,
        } as React.CSSProperties
      }
    />
  );
}
