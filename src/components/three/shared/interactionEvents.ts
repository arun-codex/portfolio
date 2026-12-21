export type CyberRingEventType = "hover-scan" | "scan-end" | "click-pulse";

export interface CyberRingEventDetail {
  type: CyberRingEventType;
  /** Optional portrait bounding rect in CSS pixels at the time of the event. */
  centerX?: number;
  centerY?: number;
  radius?: number;
  timestamp: number;
}

export const CYBER_RING_EVENT_NAME = "arunx:cyber-rings";

export function emitCyberRingEvent(
  type: CyberRingEventType,
  coords?: { centerX: number; centerY: number; radius: number }
): void {
  if (typeof window === "undefined") return;
  const detail: CyberRingEventDetail = {
    type,
    centerX: coords?.centerX,
    centerY: coords?.centerY,
    radius: coords?.radius,
    timestamp: performance.now(),
  };
  window.dispatchEvent(new CustomEvent<CyberRingEventDetail>(CYBER_RING_EVENT_NAME, { detail }));
}

export function subscribeCyberRingEvents(
  handler: (detail: CyberRingEventDetail) => void
): () => void {
  if (typeof window === "undefined") return () => {};
  const listener = (event: Event) => {
    const custom = event as CustomEvent<CyberRingEventDetail>;
    if (custom.detail && typeof custom.detail.type === "string") {
      handler(custom.detail);
    }
  };
  window.addEventListener(CYBER_RING_EVENT_NAME, listener);
  return () => window.removeEventListener(CYBER_RING_EVENT_NAME, listener);
}
