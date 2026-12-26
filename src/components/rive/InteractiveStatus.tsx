"use client";

import { useMotionPreferences } from "@/hooks/useMotionPreferences";
import { cn } from "@/lib/utils";

export type InteractiveStatusState = "idle" | "processing" | "success" | "error";

interface InteractiveStatusProps {
  variant: "delivery" | "shield";
  state?: InteractiveStatusState;
  size?: number;
  className?: string;
}

/**
 * Interactive Status symbol for Contact delivery & security feedback.
 *
 * NOTE (Phase U — Rive Asset Status):
 * Original `.riv` assets (`public/rive/contact-delivery.riv`, `public/rive/security-shield.riv`)
 * are not yet authored in the repo. This renders a lightweight original SVG fallback
 * with zero extra WebGL contexts and full reduced-motion support.
 */
export function InteractiveStatus({
  variant,
  state = "idle",
  size = 24,
  className,
}: InteractiveStatusProps) {
  const { reducedMotion } = useMotionPreferences();
  const color =
    state === "success"
      ? "#5EEAD4"
      : state === "error"
      ? "#F87171"
      : state === "processing"
      ? "#22D3EE"
      : "#A78BFA";

  if (variant === "delivery") {
    return (
      <span
        aria-hidden="true"
        data-rive-fallback="contact-delivery"
        data-status-state={state}
        className={cn("inline-flex shrink-0 items-center justify-center", className)}
        style={{ width: size, height: size }}
      >
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <circle
            cx="12"
            cy="12"
            r="9.5"
            stroke={color}
            strokeWidth="1.5"
            strokeOpacity="0.45"
          />
          {state === "success" ? (
            <path
              d="M7.5 12.2L10.6 15.3L16.8 9"
              stroke={color}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : state === "error" ? (
            <path
              d="M9 9L15 15M15 9L9 15"
              stroke={color}
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          ) : (
            <path
              d="M6.5 12L17.5 7L14.2 17.5L11.4 13.4L6.5 12Z"
              stroke={color}
              strokeWidth="1.5"
              strokeLinejoin="round"
              className={!reducedMotion && state === "processing" ? "animate-pulse" : undefined}
            />
          )}
        </svg>
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      data-rive-fallback="security-shield"
      data-status-state={state}
      className={cn("inline-flex shrink-0 items-center justify-center", className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path
          d="M12 3L19 6V11.5C19 16 15.9 19.7 12 21C8.1 19.7 5 16 5 11.5V6L12 3Z"
          stroke={color}
          strokeWidth="1.5"
          strokeLinejoin="round"
          fill={color}
          fillOpacity="0.12"
        />
        <path
          d="M9 12.1L11.1 14.2L15.3 10"
          stroke={color}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
