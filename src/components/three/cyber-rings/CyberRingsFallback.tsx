"use client";

import { CYBER_RING_COLORS } from "./constants";

interface CyberRingsFallbackProps {
  /** Slightly dims fallback when rendered behind an active WebGL canvas fade-in. */
  reducedMotion?: boolean;
  /** True when WebGL is unavailable and this static SVG is the primary display. */
  staticMode?: boolean;
}

export function CyberRingsFallback({
  reducedMotion = false,
  staticMode = false,
}: CyberRingsFallbackProps) {
  return (
    <svg
      viewBox="0 0 420 420"
      className="pointer-events-none select-none w-full h-full overflow-visible"
      aria-hidden="true"
      data-cyber-rings-fallback={staticMode ? "static" : "initial"}
      data-reduced-motion={reducedMotion ? "true" : "false"}
    >
      <defs>
        <linearGradient id="cr-ring-inner" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={CYBER_RING_COLORS.primaryPurple} stopOpacity="0.88" />
          <stop offset="55%" stopColor={CYBER_RING_COLORS.cyberBlue} stopOpacity="0.72" />
          <stop offset="100%" stopColor={CYBER_RING_COLORS.secondaryViolet} stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id="cr-ring-middle" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={CYBER_RING_COLORS.accentCyan} stopOpacity="0.65" />
          <stop offset="60%" stopColor={CYBER_RING_COLORS.secondaryViolet} stopOpacity="0.45" />
          <stop offset="100%" stopColor={CYBER_RING_COLORS.cyberBlue} stopOpacity="0.18" />
        </linearGradient>
        <linearGradient id="cr-ring-outer" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={CYBER_RING_COLORS.metallicSilver} stopOpacity="0.48" />
          <stop offset="50%" stopColor={CYBER_RING_COLORS.cyberBlue} stopOpacity="0.32" />
          <stop offset="100%" stopColor={CYBER_RING_COLORS.primaryPurple} stopOpacity="0.4" />
        </linearGradient>
      </defs>

      {/* Ring 1: Inner security ring */}
      <g transform="rotate(-8 210 210)">
        <ellipse
          cx="210"
          cy="210"
          rx="142"
          ry="139"
          fill="none"
          stroke="url(#cr-ring-inner)"
          strokeWidth="1.5"
          strokeDasharray="190 14 48 14 140 12"
        />
        <circle cx="352" cy="210" r="2.5" fill={CYBER_RING_COLORS.accentCyan} opacity="0.85" />
        <circle cx="70" cy="210" r="2" fill={CYBER_RING_COLORS.primaryPurple} opacity="0.85" />
      </g>

      {/* Ring 2: Tilted network orbit */}
      <g transform="rotate(-19 210 210)">
        <ellipse
          cx="210"
          cy="210"
          rx="168"
          ry="145"
          fill="none"
          stroke="url(#cr-ring-middle)"
          strokeWidth="1.15"
          strokeDasharray="12 10 220 18 85 14"
        />
        <circle cx="378" cy="210" r="3" fill={CYBER_RING_COLORS.accentCyan} opacity="0.78" />
        <circle cx="115" cy="90" r="2.2" fill={CYBER_RING_COLORS.secondaryViolet} opacity="0.7" />
        <circle cx="290" cy="336" r="2.2" fill={CYBER_RING_COLORS.cyberBlue} opacity="0.75" />
      </g>

      {/* Ring 3: Broken outer cyber orbit */}
      <g transform="rotate(26 210 210)">
        <ellipse
          cx="210"
          cy="210"
          rx="194"
          ry="142"
          fill="none"
          stroke="url(#cr-ring-outer)"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeDasharray="110 38 62 32 130 46 58 28"
        />
        <circle cx="404" cy="210" r="2.4" fill={CYBER_RING_COLORS.metallicSilver} opacity="0.75" />
        <circle cx="24" cy="190" r="2" fill={CYBER_RING_COLORS.accentCyan} opacity="0.65" />
      </g>
    </svg>
  );
}
