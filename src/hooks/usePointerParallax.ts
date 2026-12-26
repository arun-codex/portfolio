"use client";

import { useCallback, useRef } from "react";

/**
 * Lightweight ref-based normalized pointer parallax calculator.
 * Avoids React re-renders during continuous pointer motion.
 */
export function usePointerParallax(maxPx = 12) {
  const coordsRef = useRef({ x: 0, y: 0 });

  const onPointerMove = useCallback(
    (clientX: number, clientY: number, rect: DOMRect) => {
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const nx = Math.max(-1, Math.min(1, (clientX - cx) / Math.max(1, rect.width / 2)));
      const ny = Math.max(-1, Math.min(1, (clientY - cy) / Math.max(1, rect.height / 2)));
      coordsRef.current = { x: nx * maxPx, y: ny * maxPx };
      return coordsRef.current;
    },
    [maxPx]
  );

  const reset = useCallback(() => {
    coordsRef.current = { x: 0, y: 0 };
    return coordsRef.current;
  }, []);

  return { coordsRef, onPointerMove, reset };
}
