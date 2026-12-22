"use client";

import { CYBER_RING_COLORS, INTERACTION_LIMITS } from "./constants";

interface SecurityScanProps {
  /** Key incremented on hover scan start to trigger CSS scanline once per cooldown window. */
  scanKey: number;
  /** Key incremented on click pulse to trigger radial wave expansion. */
  pulseKey: number;
  reducedMotion: boolean;
}

export function SecurityScan({ scanKey, pulseKey, reducedMotion }: SecurityScanProps) {
  if (reducedMotion) return null;

  return (
    <>
      {/* Subtle top-to-bottom holographic scan line inside the circular portrait frame */}
      {scanKey > 0 && (
        <div
          key={`scan-${scanKey}`}
          className="pointer-events-none absolute inset-0 rounded-full overflow-hidden"
          aria-hidden="true"
        >
          <div
            className="absolute inset-x-0 h-[18%] -top-1/4"
            style={{
              background: `linear-gradient(180deg, transparent 0%, rgba(34, 211, 238, 0.14) 52%, rgba(34, 211, 238, 0.62) 86%, rgba(167, 139, 250, 0.35) 95%, transparent 100%)`,
              boxShadow: "0 2px 16px rgba(34, 211, 238, 0.32)",
              animation: `cyber-ring-scan ${INTERACTION_LIMITS.scanDurationSec}s cubic-bezier(0.22, 1, 0.36, 1) forwards`,
            }}
          />
          <div
            className="absolute inset-0 rounded-full"
            style={{
              boxShadow: `inset 0 0 24px rgba(34, 211, 238, 0.16)`,
              animation: `cyber-ring-scan-glow ${INTERACTION_LIMITS.scanDurationSec}s ease-out forwards`,
            }}
          />
        </div>
      )}

      {/* Subtle circular light pulse wave triggered on click/tap */}
      {pulseKey > 0 && (
        <div
          key={`pulse-${pulseKey}`}
          className="pointer-events-none absolute -inset-3 rounded-full"
          aria-hidden="true"
          style={{
            border: `1.5px solid ${CYBER_RING_COLORS.accentCyan}`,
            boxShadow: `0 0 20px rgba(34, 211, 238, 0.26), inset 0 0 14px rgba(139, 92, 246, 0.18)`,
            animation: `cyber-ring-pulse ${INTERACTION_LIMITS.clickDurationSec * 0.72}s cubic-bezier(0.16, 1, 0.3, 1) forwards`,
          }}
        />
      )}
    </>
  );
}
