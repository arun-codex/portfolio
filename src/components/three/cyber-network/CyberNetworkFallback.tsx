"use client";

import { NETWORK_COLORS } from "./constants";

const STATIC_NODES: ReadonlyArray<{ x: number; y: number; r: number; c: string; o: number }> = [
  { x: 110, y: 120, r: 2.6, c: NETWORK_COLORS.primaryPurple, o: 0.32 },
  { x: 245, y: 210, r: 2.1, c: NETWORK_COLORS.secondaryIndigo, o: 0.22 },
  { x: 185, y: 420, r: 2.9, c: NETWORK_COLORS.activeCyan, o: 0.26 },
  { x: 420, y: 105, r: 2.2, c: NETWORK_COLORS.neutralSlate, o: 0.2 },
  { x: 560, y: 280, r: 1.8, c: NETWORK_COLORS.secondaryIndigo, o: 0.14 },
  { x: 760, y: 150, r: 2.4, c: NETWORK_COLORS.highlightViolet, o: 0.24 },
  { x: 960, y: 95, r: 2.8, c: NETWORK_COLORS.activeCyan, o: 0.28 },
  { x: 1160, y: 180, r: 2.3, c: NETWORK_COLORS.primaryPurple, o: 0.28 },
  { x: 1320, y: 125, r: 2.6, c: NETWORK_COLORS.activeCyan, o: 0.32 },
  { x: 1290, y: 430, r: 2.1, c: NETWORK_COLORS.secondaryIndigo, o: 0.22 },
  { x: 1120, y: 690, r: 2.7, c: NETWORK_COLORS.highlightViolet, o: 0.25 },
  { x: 900, y: 740, r: 2.1, c: NETWORK_COLORS.neutralSlate, o: 0.18 },
  { x: 640, y: 710, r: 2.5, c: NETWORK_COLORS.activeCyan, o: 0.24 },
  { x: 340, y: 720, r: 2.4, c: NETWORK_COLORS.primaryPurple, o: 0.26 },
  { x: 125, y: 660, r: 2.6, c: NETWORK_COLORS.secondaryIndigo, o: 0.28 },
];

const STATIC_EDGES: ReadonlyArray<[number, number]> = [
  [0, 1],
  [1, 3],
  [0, 2],
  [2, 14],
  [2, 13],
  [3, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  [7, 9],
  [9, 10],
  [10, 11],
  [11, 12],
  [12, 13],
  [13, 14],
  [4, 5],
  [4, 1],
];

interface CyberNetworkFallbackProps {
  mode: "reduced-motion" | "static";
}

export function CyberNetworkFallback({ mode }: CyberNetworkFallbackProps) {
  return (
    <svg
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      className="w-full h-full pointer-events-none select-none opacity-85"
      aria-hidden="true"
      data-cyber-network-fallback={mode}
    >
      <g stroke={NETWORK_COLORS.secondaryIndigo} strokeOpacity="0.1" strokeWidth="1">
        {STATIC_EDGES.map(([a, b]) => (
          <line
            key={`${a}-${b}`}
            x1={STATIC_NODES[a].x}
            y1={STATIC_NODES[a].y}
            x2={STATIC_NODES[b].x}
            y2={STATIC_NODES[b].y}
          />
        ))}
      </g>
      <g>
        {STATIC_NODES.map((node, idx) => (
          <circle
            key={idx}
            cx={node.x}
            cy={node.y}
            r={node.r}
            fill={node.c}
            opacity={node.o}
          />
        ))}
      </g>
    </svg>
  );
}
