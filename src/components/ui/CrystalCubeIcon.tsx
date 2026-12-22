"use client";

import { useId } from "react";

interface CrystalCubeIconProps {
  active: boolean;
  hovered?: boolean;
  transitioning?: boolean;
  size?: number;
}

/**
 * Lightweight faceted 3D crystal cube rendered with pure inline SVG +
 * CSS compositor transforms. Zero WebGL contexts and zero Three.js imports.
 */
export function CrystalCubeIcon({
  active,
  hovered = false,
  transitioning = false,
  size = 20,
}: CrystalCubeIconProps) {
  const uid = useId().replace(/:/g, "");
  const topGrad = `cube-top-${uid}`;
  const leftGrad = `cube-left-${uid}`;
  const rightGrad = `cube-right-${uid}`;
  const innerGlow = `cube-glow-${uid}`;

  const rotation = active
    ? hovered
      ? "rotate(-10deg) scale(1.06)"
      : "rotate(0deg) scale(1)"
    : hovered
      ? "rotate(12deg) scale(1.05)"
      : "rotate(0deg) scale(1)";

  return (
    <span
      aria-hidden="true"
      className="crystal-cube-wrapper relative inline-flex shrink-0 items-center justify-center"
      style={{
        width: size,
        height: size,
        transform: rotation,
        transition: transitioning
          ? "transform 480ms cubic-bezier(0.22, 1, 0.36, 1)"
          : "transform 300ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="block overflow-visible"
      >
        <defs>
          <linearGradient id={topGrad} x1="4" y1="3" x2="20" y2="11" gradientUnits="userSpaceOnUse">
            {active ? (
              <>
                <stop offset="0%" stopColor="#67E8F9" stopOpacity="0.95" />
                <stop offset="50%" stopColor="#A78BFA" stopOpacity="0.92" />
                <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0.88" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#E2E8F0" stopOpacity="0.82" />
                <stop offset="100%" stopColor="#A5B4CF" stopOpacity="0.58" />
              </>
            )}
          </linearGradient>

          <linearGradient id={leftGrad} x1="4" y1="8" x2="12" y2="21" gradientUnits="userSpaceOnUse">
            {active ? (
              <>
                <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.86" />
                <stop offset="100%" stopColor="#4C1D95" stopOpacity="0.9" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#94A3B8" stopOpacity="0.52" />
                <stop offset="100%" stopColor="#475569" stopOpacity="0.65" />
              </>
            )}
          </linearGradient>

          <linearGradient id={rightGrad} x1="20" y1="8" x2="12" y2="21" gradientUnits="userSpaceOnUse">
            {active ? (
              <>
                <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#67E8F9" stopOpacity="0.62" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#CBD5E1" stopOpacity="0.62" />
                <stop offset="100%" stopColor="#64748B" stopOpacity="0.48" />
              </>
            )}
          </linearGradient>

          <radialGradient id={innerGlow} cx="50%" cy="46%" r="55%">
            <stop
              offset="0%"
              stopColor={active ? "#67E8F9" : "#E2E8F0"}
              stopOpacity={active ? "0.45" : "0.14"}
            />
            <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Subtle ambient refraction behind active cube */}
        {active && (
          <circle cx="12" cy="12" r="10.5" fill={`url(#${innerGlow})`} />
        )}

        {/* Isometric top facet */}
        <polygon
          points="12,2.5 20.2,7.25 12,12 3.8,7.25"
          fill={`url(#${topGrad})`}
          stroke={active ? "rgba(255,255,255,0.75)" : "rgba(255,255,255,0.42)"}
          strokeWidth="0.7"
          strokeLinejoin="round"
        />

        {/* Isometric left facet */}
        <polygon
          points="3.8,7.25 12,12 12,21.5 3.8,16.75"
          fill={`url(#${leftGrad})`}
          stroke={active ? "rgba(196,181,253,0.68)" : "rgba(226,232,240,0.28)"}
          strokeWidth="0.7"
          strokeLinejoin="round"
        />

        {/* Isometric right facet */}
        <polygon
          points="20.2,7.25 12,12 12,21.5 20.2,16.75"
          fill={`url(#${rightGrad})`}
          stroke={active ? "rgba(103,232,249,0.78)" : "rgba(226,232,240,0.34)"}
          strokeWidth="0.7"
          strokeLinejoin="round"
        />

        {/* Internal crystal refraction diagonal */}
        <line
          x1="12"
          y1="2.5"
          x2="12"
          y2="12"
          stroke={active ? "rgba(255,255,255,0.5)" : "rgba(255,255,255,0.22)"}
          strokeWidth="0.55"
        />
        <line
          x1="3.8"
          y1="7.25"
          x2="20.2"
          y2="7.25"
          stroke={active ? "rgba(255,255,255,0.28)" : "rgba(255,255,255,0.12)"}
          strokeWidth="0.45"
        />
      </svg>
    </span>
  );
}
