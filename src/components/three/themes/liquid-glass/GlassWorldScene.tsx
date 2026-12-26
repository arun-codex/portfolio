"use client";

/**
 * Liquid Glass 3D — Floating Glass World background layer.
 * Warm stone, copper, and translucent optical glass curves with restrained blur.
 */
export function GlassWorldScene() {
  return (
    <div
      aria-hidden="true"
      data-theme-3d-scene="liquid-glass-world"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div
        className="absolute -right-20 top-[14%] h-[420px] w-[420px] rounded-full opacity-55"
        style={{
          background:
            "radial-gradient(circle at 35% 35%, rgba(255,255,255,0.65) 0%, rgba(200,169,138,0.22) 42%, rgba(139,94,60,0.08) 70%, transparent 100%)",
          border: "1px solid rgba(139,94,60,0.18)",
          boxShadow: "inset 0 2px 18px rgba(255,255,255,0.55)",
        }}
      />
      <div
        className="absolute -left-24 bottom-[12%] h-[340px] w-[340px] rounded-full opacity-50"
        style={{
          background:
            "radial-gradient(circle at 60% 35%, rgba(255,255,255,0.58) 0%, rgba(190,165,140,0.18) 46%, transparent 78%)",
          border: "1px solid rgba(139,94,60,0.14)",
          boxShadow: "inset 0 2px 16px rgba(255,255,255,0.45)",
        }}
      />
    </div>
  );
}
