"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useMotionPreferences } from "@/hooks/useMotionPreferences";

interface CyberpunkPortraitScannerProps {
  children: ReactNode;
  enabled: boolean;
  label: string;
}

/**
 * Cyberpunk 3D Mode — Angular neon-green holographic portrait scanner.
 * Replaces inherited Arun Dark circular orbital rings strictly for Cyberpunk.
 * Preserves sharp, undistorted square portrait framing with 3 parallax depth layers.
 */
export function CyberpunkPortraitScanner({
  children,
  enabled,
  label,
}: CyberpunkPortraitScannerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const bracketsRef = useRef<HTMLDivElement | null>(null);
  const scanTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { reducedMotion, finePointerHover } = useMotionPreferences();
  const [hovered, setHovered] = useState(false);
  const [scanning, setScanning] = useState(false);

  const clearScanTimer = useCallback(() => {
    if (scanTimerRef.current !== null) {
      clearTimeout(scanTimerRef.current);
      scanTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearScanTimer();
  }, [clearScanTimer]);

  const triggerScan = useCallback(() => {
    if (!enabled || scanning) return;
    if (reducedMotion) return;
    clearScanTimer();
    setScanning(true);
    scanTimerRef.current = setTimeout(() => {
      setScanning(false);
      scanTimerRef.current = null;
    }, 1450);
  }, [clearScanTimer, enabled, reducedMotion, scanning]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      if (!enabled || reducedMotion || !finePointerHover || e.pointerType !== "mouse") return;
      const box = containerRef.current?.getBoundingClientRect();
      if (!box) return;
      const nx = Math.max(-1, Math.min(1, (e.clientX - (box.left + box.width / 2)) / (box.width / 2)));
      const ny = Math.max(-1, Math.min(1, (e.clientY - (box.top + box.height / 2)) / (box.height / 2)));

      if (frameRef.current) {
        const rotY = (nx * 6.2).toFixed(2);
        const rotX = (-ny * 6.2).toFixed(2);
        frameRef.current.style.transform = `perspective(900px) rotateX(${rotX}deg) rotateY(${rotY}deg)`;
      }
      if (bracketsRef.current) {
        const tx = (nx * 5).toFixed(2);
        const ty = (ny * 5).toFixed(2);
        bracketsRef.current.style.transform = `translate3d(${tx}px, ${ty}px, 24px)`;
      }
    },
    [enabled, finePointerHover, reducedMotion]
  );

  const handlePointerLeave = useCallback(() => {
    setHovered(false);
    if (frameRef.current) {
      frameRef.current.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg)";
    }
    if (bracketsRef.current) {
      bracketsRef.current.style.transform = "translate3d(0px, 0px, 24px)";
    }
  }, []);

  if (!enabled) {
    return <>{children}</>;
  }

  return (
    <div
      ref={containerRef}
      data-cyberpunk-scanner="active"
      data-scanner-state={scanning ? "scanning" : hovered ? "hover" : "idle"}
      className="relative h-full w-full select-none"
      style={{ perspective: "900px" }}
    >
      {/* Technical labels positioned cleanly outside the targeting brackets */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-9 left-0 right-0 flex items-center justify-between font-mono text-[10px] tracking-[0.14em]"
        style={{ color: scanning ? "#00FF00" : "#00CC66" }}
      >
        <span>[ARUNX]</span>
        <span>PROFILE_01</span>
      </div>

      {/* 3D Tiltable Assembly */}
      <div
        ref={frameRef}
        className="relative h-full w-full transition-transform duration-300 ease-out will-change-transform"
        style={{ transformStyle: "preserve-3d" }}
      >
        {/* Layer 1: Dark angular technical backing grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-2 border border-[#003D1F] bg-black/90"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(0,255,0,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,255,0,0.08) 1px, transparent 1px)",
            backgroundSize: "18px 18px",
            boxShadow: hovered || scanning ? "0 0 24px rgba(0,255,0,0.18)" : "0 0 12px rgba(0,255,0,0.08)",
            transform: "translateZ(-16px)",
          }}
        />

        {/* Layer 2: Sharp square profile photograph */}
        <div
          className="relative h-full w-full overflow-hidden border border-[#00CC66]/70 bg-black"
          style={{
            boxShadow: "inset 0 0 0 1px rgba(0, 61, 31, 0.9)",
          }}
        >
          {children}

          {/* Temporary scanline & faint wireframe grid ONLY during active user-triggered scan */}
          {scanning && (
            <>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-20"
                style={{
                  backgroundImage:
                    "linear-gradient(to right, rgba(0,255,0,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,255,0,0.14) 1px, transparent 1px)",
                  backgroundSize: "24px 24px",
                  opacity: 0.42,
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 z-30 h-[3px]"
                style={{
                  background: "linear-gradient(90deg, transparent, #00FF00, transparent)",
                  boxShadow: "0 0 16px rgba(0,255,0,0.95), 0 0 28px rgba(0,204,102,0.55)",
                  animation: "cyberpunk-portrait-scan 1.4s cubic-bezier(0.22, 1, 0.36, 1) forwards",
                }}
              />
            </>
          )}
        </div>

        {/* Layer 3: Four independent foreground corner targeting brackets */}
        <div
          ref={bracketsRef}
          aria-hidden="true"
          className="pointer-events-none absolute -inset-3 z-20 transition-transform duration-200 ease-out will-change-transform"
          style={{
            transform: "translate3d(0px, 0px, 24px)",
            padding: scanning ? "6px" : hovered ? "0px" : "2px",
          }}
        >
          <span className="absolute left-0 top-0 h-6 w-6 border-l-2 border-t-2 border-[#00FF00]" />
          <span className="absolute right-0 top-0 h-6 w-6 border-r-2 border-t-2 border-[#00FF00]" />
          <span className="absolute bottom-0 left-0 h-6 w-6 border-b-2 border-l-2 border-[#00FF00]" />
          <span className="absolute bottom-0 right-0 h-6 w-6 border-b-2 border-r-2 border-[#00FF00]" />

          {/* Side alignment ticks */}
          <span className="absolute left-0 top-1/2 h-3 w-[2px] -translate-y-1/2 bg-[#00CC66]" />
          <span className="absolute right-0 top-1/2 h-3 w-[2px] -translate-y-1/2 bg-[#00CC66]" />
        </div>

        {/* Semantic accessible trigger button */}
        <button
          type="button"
          onClick={triggerScan}
          onPointerEnter={() => setHovered(true)}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          aria-label={label}
          className="absolute inset-0 z-30 cursor-crosshair bg-transparent focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00FF00] focus-visible:ring-offset-4 focus-visible:ring-offset-black"
        />
      </div>

      {/* Bottom technical status line positioned cleanly outside the targeting brackets */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-9 left-0 right-0 flex items-center justify-between font-mono text-[10px] tracking-[0.12em]"
      >
        <span style={{ color: "#A0A0A0" }}>
          <span className="mr-1.5 inline-block h-1.5 w-1.5 bg-[#00FF00]" />
          SYSTEM ONLINE
        </span>
        <span style={{ color: scanning ? "#00FF00" : "#00CC66" }}>
          {scanning ? "SCANNING" : "SCAN READY"}
        </span>
      </div>
    </div>
  );
}
