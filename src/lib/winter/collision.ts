import { BOTTOM_SURFACE_ID } from "./config";
import { sampleSnowDepth } from "./accumulation";
import type { SnowSurfaceRect, SnowSurfaceState, Snowball } from "./types";

export interface SupportHit {
  surfaceId: string;
  supportY: number; // viewport Y of snow top directly under X
  rect: SnowSurfaceRect;
}

/**
 * Finds the highest eligible supporting surface directly below point (x, y).
 */
export function findSupportBelow(
  x: number,
  y: number,
  bottomMargin: number,
  rects: readonly SnowSurfaceRect[],
  surfaces: ReadonlyMap<string, SnowSurfaceState>,
  viewportHeight: number
): SupportHit {
  let best: SupportHit | null = null;

  for (const rect of rects) {
    if (!rect.visible || rect.isBottomBank) continue;
    if (x < rect.left + 2 || x > rect.right - 2) continue;
    const state = surfaces.get(rect.id);
    const snowH = state ? sampleSnowDepth(state, x - rect.left) : 0;
    const snowTopY = rect.top - snowH;
    // Surface top must be at or below the bottom of the snowball (with small tolerance for resting embed)
    if (snowTopY >= y - Math.max(8, bottomMargin * 0.45) && snowTopY <= viewportHeight + 40) {
      if (!best || snowTopY < best.supportY) {
        best = { surfaceId: rect.id, supportY: snowTopY, rect };
      }
    }
  }

  if (best) return best;

  const bottomState = surfaces.get(BOTTOM_SURFACE_ID);
  const bankH = bottomState ? sampleSnowDepth(bottomState, x) : 0;
  const bankY = viewportHeight - bankH;
  return {
    surfaceId: BOTTOM_SURFACE_ID,
    supportY: bankY,
    rect: {
      id: BOTTOM_SURFACE_ID,
      left: 0,
      top: viewportHeight,
      right: bottomState?.width ?? 1000,
      bottom: viewportHeight,
      width: bottomState?.width ?? 1000,
      height: 0,
      borderRadius: 0,
      isBottomBank: true,
      visible: true,
    },
  };
}

/**
 * Checks whether a dropped snowball sits cleanly above a valid target ball to form or extend a snowman stack.
 * Forgiving horizontal snap tolerance makes manual stacking pleasant on desktop & touch,
 * while strictly rejecting side-by-side placements.
 */
export function isValidStackCandidate(upper: Snowball, lower: Snowball): boolean {
  if (upper.id === lower.id) return false;
  if (upper.dragging || lower.dragging) return false;
  if (!lower.resting && Math.abs(lower.vy) > 65) return false;
  // Prevent placing a giant boulder onto a tiny head
  if (upper.radius > lower.radius * 1.18) return false;
  // Must approach from above the lower ball's center
  if (upper.y >= lower.y - lower.radius * 0.35) return false;

  const dx = Math.abs(upper.x - lower.x);
  const maxHorizontalOffset = Math.max(lower.radius * 0.95, (lower.radius + upper.radius) * 0.62);
  if (dx > maxHorizontalOffset) return false;

  const dy = lower.y - upper.y;
  const minCenterDist = (lower.radius + upper.radius) * 0.52;
  const maxCenterDist = lower.radius + upper.radius + Math.max(26, upper.radius * 1.25);
  return dy >= minCenterDist && dy <= maxCenterDist;
}

export function clampBallToViewport(ball: Snowball, width: number, height: number): void {
  const minX = ball.radius + 4;
  const maxX = Math.max(minX, width - ball.radius - 4);
  if (ball.x < minX) {
    ball.x = minX;
    ball.vx = Math.abs(ball.vx) * 0.28;
  } else if (ball.x > maxX) {
    ball.x = maxX;
    ball.vx = -Math.abs(ball.vx) * 0.28;
  }
  if (ball.y < ball.radius + 4) {
    ball.y = ball.radius + 4;
    if (ball.vy < 0) ball.vy *= -0.2;
  }
  if (ball.y > height - ball.radius * 0.5) {
    ball.y = height - ball.radius * 0.5;
    ball.vy = 0;
  }
}
