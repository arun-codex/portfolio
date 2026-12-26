"use client";

import { useMotionPreferences } from "@/hooks/useMotionPreferences";

/**
 * Light 3D — Architectural Studio background layer.
 * Matte porcelain planes, minimalist geometric blocks, and soft daylight shadows.
 * Zero WebGL context overhead alongside page content; respects reduced motion.
 */
export function ArchitecturalStudioScene() {
  const { reducedMotion } = useMotionPreferences();

  return (
    <div
      aria-hidden="true"
      data-theme-3d-scene="light-architectural-studio"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 18% 18%, rgba(109,40,217,0.06) 0%, transparent 45%), radial-gradient(ellipse at 82% 72%, rgba(2,132,199,0.06) 0%, transparent 48%)",
        }}
      />
      {/* Architectural floating planes */}
      <div
        className="absolute right-[8%] top-[18%] h-44 w-44 rounded-3xl border border-slate-300/60 bg-white/65 shadow-[0_24px_60px_rgba(15,23,42,0.07)]"
        style={{
          transform: reducedMotion ? "none" : "perspective(900px) rotateX(18deg) rotateY(-22deg)",
          backdropFilter: "blur(6px)",
        }}
      />
      <div
        className="absolute left-[6%] bottom-[16%] h-32 w-56 rounded-2xl border border-slate-200/80 bg-white/60 shadow-[0_20px_50px_rgba(15,23,42,0.06)]"
        style={{
          transform: reducedMotion ? "none" : "perspective(900px) rotateX(-14deg) rotateY(18deg)",
        }}
      />
      <div
        className="absolute right-[24%] bottom-[22%] h-20 w-20 rounded-full border border-sky-200/70 bg-gradient-to-br from-white to-slate-100/80 shadow-[0_14px_32px_rgba(2,132,199,0.08)]"
      />
    </div>
  );
}
