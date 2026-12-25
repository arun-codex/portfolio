import { WINTER_CONFIG } from "./config";
import type { SnowSurfaceState } from "./types";

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Creates a typed-array height map with gentle natural uneven initial powder.
 */
export function createSurfaceState(
  id: string,
  width: number,
  maxDepth: number,
  isBottomBank: boolean,
  borderRadius = 0,
  rng: () => number = Math.random
): SnowSurfaceState {
  const columnWidth = WINTER_CONFIG.columnWidth;
  const safeW = Math.max(columnWidth * 2, width);
  const cols = Math.ceil(safeW / columnWidth) + 1;
  const heights = new Float32Array(cols);

  const phaseA = rng() * Math.PI * 2;
  const phaseB = rng() * Math.PI * 2;
  const minD = isBottomBank ? WINTER_CONFIG.initialBottomDepthMin : WINTER_CONFIG.initialCardDepthMin;
  const maxD = isBottomBank ? WINTER_CONFIG.initialBottomDepthMax : WINTER_CONFIG.initialCardDepthMax;

  for (let i = 0; i < cols; i++) {
    const t = i / Math.max(1, cols - 1);
    // Natural soft taper near rounded card corners so drifts hug the card shape
    const edgeFactor = isBottomBank
      ? 1
      : clamp(Math.sin(t * Math.PI) * 2.4, 0.22, 1);

    const wave =
      Math.sin(t * Math.PI * 3.1 + phaseA) * 0.45 +
      Math.sin(t * Math.PI * 7.3 + phaseB) * 0.25 +
      (rng() - 0.5) * 0.16;
    const norm = clamp(0.5 + wave * 0.5, 0.12, 1);
    const depth = (minD + (maxD - minD) * norm) * edgeFactor;
    heights[i] = clamp(depth, 0, maxDepth);
  }

  // Soften initial profile
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 1; i < cols - 1; i++) {
      heights[i] = heights[i - 1] * 0.2 + heights[i] * 0.6 + heights[i + 1] * 0.2;
    }
  }

  return {
    id,
    width: safeW,
    columnWidth,
    cols,
    heights,
    maxDepth,
    isBottomBank,
    borderRadius,
  };
}

/**
 * Resizes a snow height map smoothly, resampling existing depths proportionally
 * so snow remains intact across orientation changes and responsive reflows.
 */
export function resizeSurfaceState(
  state: SnowSurfaceState,
  newWidth: number,
  newMaxDepth: number,
  borderRadius = state.borderRadius
): void {
  const safeW = Math.max(state.columnWidth * 2, newWidth);
  const newCols = Math.ceil(safeW / state.columnWidth) + 1;
  if (newCols === state.cols && Math.abs(state.width - safeW) < 1 && state.maxDepth === newMaxDepth) {
    state.borderRadius = borderRadius;
    return;
  }

  const next = new Float32Array(newCols);
  const maxIdxOld = Math.max(1, state.cols - 1);
  const maxIdxNew = Math.max(1, newCols - 1);
  for (let i = 0; i < newCols; i++) {
    const srcPos = (i / maxIdxNew) * maxIdxOld;
    const i0 = Math.floor(srcPos);
    const i1 = Math.min(state.cols - 1, i0 + 1);
    const frac = srcPos - i0;
    const interpolated = state.heights[i0] * (1 - frac) + state.heights[i1] * frac;
    next[i] = Math.min(newMaxDepth, interpolated);
  }

  state.width = safeW;
  state.cols = newCols;
  state.heights = next;
  state.maxDepth = newMaxDepth;
  state.borderRadius = borderRadius;
}

export function sampleSnowDepth(state: SnowSurfaceState, localX: number): number {
  const idx = clamp(localX / state.columnWidth, 0, state.cols - 1);
  const i0 = Math.floor(idx);
  const i1 = Math.min(state.cols - 1, i0 + 1);
  const frac = idx - i0;
  return state.heights[i0] * (1 - frac) + state.heights[i1] * frac;
}

export function totalSurfaceSnow(state: SnowSurfaceState): number {
  let sum = 0;
  for (let i = 0; i < state.cols; i++) sum += state.heights[i];
  return sum;
}

/**
 * Deposits falling or scattered snow at localX with neighbor spreading so drifts
 * remain soft and rounded rather than sharp spikes.
 */
export function depositSnow(state: SnowSurfaceState, localX: number, amount: number): void {
  if (amount <= 0) return;
  const center = clamp(Math.round(localX / state.columnWidth), 0, state.cols - 1);
  const spread = state.isBottomBank ? 3 : 2;
  for (let d = -spread; d <= spread; d++) {
    const idx = center + d;
    if (idx < 0 || idx >= state.cols) continue;
    const weight = Math.exp(-(d * d) / (spread * 0.9));
    // Slightly taper edges on non-bottom cards
    const edgeScale = state.isBottomBank
      ? 1
      : idx === 0 || idx === state.cols - 1
      ? 0.35
      : 1;
    state.heights[idx] = Math.min(state.maxDepth, state.heights[idx] + amount * weight * edgeScale);
  }
}

/**
 * Physically carves snow underneath a dragged pointer or rolling snowball.
 * Returns the exact amount of snow mass collected.
 */
export function collectSnow(
  state: SnowSurfaceState,
  localX: number,
  radiusPx: number,
  efficiency = 0.85
): number {
  const halfCols = Math.max(1, Math.ceil(radiusPx / state.columnWidth));
  const center = clamp(Math.round(localX / state.columnWidth), 0, state.cols - 1);
  let collected = 0;

  for (let d = -halfCols; d <= halfCols; d++) {
    const idx = center + d;
    if (idx < 0 || idx >= state.cols) continue;
    const normDist = Math.abs(d) / (halfCols + 0.35);
    const falloff = Math.max(0, 1 - normDist * normDist);
    const current = state.heights[idx];
    if (current <= 0.15) continue;
    const removed = current * clamp(efficiency * falloff, 0, 0.92);
    state.heights[idx] = Math.max(0, current - removed);
    collected += removed;
  }

  return collected;
}

/**
 * Gentle angle-of-repose relaxation so peaks settle naturally and brushed paths soften over time.
 */
export function relaxSnow(state: SnowSurfaceState, dt: number): void {
  const maxSlope = state.isBottomBank ? 2.4 : 1.9;
  const blend = clamp(dt * 2.2, 0, 0.25);
  const h = state.heights;
  for (let i = 0; i < state.cols - 1; i++) {
    const diff = h[i] - h[i + 1];
    if (Math.abs(diff) > maxSlope) {
      const transfer = (diff - Math.sign(diff) * maxSlope) * 0.5 * blend;
      h[i] = Math.max(0, h[i] - transfer);
      h[i + 1] = Math.max(0, h[i + 1] + transfer);
    }
  }
}

/**
 * Returns smoothed top Y contour points in viewport coordinates for quadratic curve rendering.
 */
export function buildSnowContourPoints(
  state: SnowSurfaceState,
  originLeft: number,
  surfaceTopY: number,
  meltFactor: number
): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [];
  const scale = clamp(meltFactor, 0, 1);
  for (let i = 0; i < state.cols; i++) {
    const x = originLeft + Math.min(state.width, i * state.columnWidth);
    const depth = state.heights[i] * scale;
    pts.push({ x, y: surfaceTopY - depth });
  }
  return pts;
}
