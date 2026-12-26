"use client";

import { useMotionPreferences } from "@/hooks/useMotionPreferences";

/**
 * Cyberpunk 3D — Cyber Matrix background layer.
 * Angular black perspective wireframe grid and vertical green technical accents.
 */
export function CyberMatrixScene() {
  const { reducedMotion } = useMotionPreferences();

  return (
    <div
      aria-hidden="true"
      data-theme-3d-scene="cyberpunk-cyber-matrix"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Horizon glow */}
      <div
        className="absolute inset-x-0 bottom-[28%] h-44"
        style={{
          background:
            "radial-gradient(ellipse at 50% 100%, rgba(0, 255, 0, 0.12) 0%, transparent 70%)",
        }}
      />
      {/* Perspective wireframe terrain */}
      <div
        className="absolute inset-x-[-20%] bottom-[-10%] h-[48vh] opacity-55"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(0,255,0,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,255,0,0.16) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          transform: "perspective(640px) rotateX(68deg)",
          transformOrigin: "center bottom",
          maskImage: "linear-gradient(to top, rgba(0,0,0,0.9), transparent 90%)",
          WebkitMaskImage: "linear-gradient(to top, rgba(0,0,0,0.9), transparent 90%)",
          animation: reducedMotion ? "none" : "arunx-grid-drift 4s linear infinite",
        }}
      />
      {/* Sparse vertical data columns */}
      <div className="absolute left-[10%] top-[14%] h-48 w-px bg-gradient-to-b from-transparent via-[#00FF00]/30 to-transparent" />
      <div className="absolute right-[14%] top-[22%] h-64 w-px bg-gradient-to-b from-transparent via-[#00FF00]/25 to-transparent" />
    </div>
  );
}
