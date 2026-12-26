"use client";

import { useMotionPreferences } from "@/hooks/useMotionPreferences";
import { cn } from "@/lib/utils";

export type AssistantOrbState = "idle" | "hover" | "active" | "processing" | "error";

interface AssistantOrbProps {
  state?: AssistantOrbState;
  size?: number;
  className?: string;
}

/**
 * ArunX Assistant Orb symbol.
 *
 * NOTE (Phase U — Rive Asset Status):
 * No licensed/original `public/rive/assistant-orb.riv` binary is present in the repo yet.
 * Per project requirements, this renders a lightweight original SVG fallback state machine
 * (zero extra WebGL contexts, zero CSP changes) until an original `.riv` asset is provided.
 */
export function AssistantOrb({
  state = "idle",
  size = 22,
  className,
}: AssistantOrbProps) {
  const { reducedMotion } = useMotionPreferences();
  const animate = !reducedMotion;

  const coreColor =
    state === "error"
      ? "#F87171"
      : state === "processing"
      ? "#22D3EE"
      : state === "active"
      ? "#A78BFA"
      : "#8B5CF6";

  const ringColor = state === "processing" ? "#5EEAD4" : "#22D3EE";

  return (
    <span
      aria-hidden="true"
      data-rive-fallback="assistant-orb"
      data-orb-state={state}
      className={cn("relative inline-flex shrink-0 items-center justify-center", className)}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle
          cx="12"
          cy="12"
          r="9"
          stroke={ringColor}
          strokeWidth="1.25"
          strokeOpacity={state === "idle" ? 0.55 : 0.9}
          strokeDasharray="10 6"
          className={animate && state === "processing" ? "animate-spin" : undefined}
          style={{
            transformOrigin: "12px 12px",
            animationDuration: "2.4s",
          }}
        />
        <circle
          cx="12"
          cy="12"
          r="5"
          fill={coreColor}
          fillOpacity={state === "active" || state === "processing" ? 0.95 : 0.78}
        />
        <circle
          cx="10.4"
          cy="10.2"
          r="1.4"
          fill="#FFFFFF"
          fillOpacity="0.72"
        />
      </svg>
    </span>
  );
}
