"use client";

import { useMotionPreferences } from "@/hooks/useMotionPreferences";

/**
 * Colobus Curio 3D — Creative Playground background layer.
 * Tactile cream paper cutouts, gold geometric emblems, forest-green & berry accents.
 */
export function CurioPlaygroundScene() {
  const { reducedMotion } = useMotionPreferences();

  return (
    <div
      aria-hidden="true"
      data-theme-3d-scene="colobus-creative-playground"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div
        className="absolute left-[5%] top-[20%] h-28 w-28 rotate-12 rounded-[26px] border-2 border-[#D4AF37]/45 bg-[#EEEDD9]/85 shadow-[8px_12px_28px_rgba(0,96,74,0.08)]"
        style={{
          transform: reducedMotion ? "rotate(12deg)" : "perspective(800px) rotateX(12deg) rotateZ(14deg)",
        }}
      />
      <div
        className="absolute right-[7%] top-[26%] h-24 w-24 rounded-full border-2 border-[#BD264A]/30 bg-[#BD264A]/[0.07] shadow-[0_16px_36px_rgba(189,38,74,0.08)]"
      />
      <div
        className="absolute left-[18%] bottom-[14%] h-20 w-36 -rotate-6 border border-[#00604A]/25 bg-[#00604A]/[0.06] shadow-[0_14px_30px_rgba(0,96,74,0.08)]"
      />
      <div
        className="absolute right-[16%] bottom-[18%] h-16 w-16 rotate-45 border border-[#D4AF37]/60 bg-[#FEFDEF]/80 shadow-[6px_10px_22px_rgba(212,175,55,0.14)]"
      />
    </div>
  );
}
