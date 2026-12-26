import type { WinterPalette } from "./types";

export interface FrostState {
  clearX: number;
  clearY: number;
  clearAlpha: number;
  opacity: number;
}

export function createFrostState(): FrostState {
  return {
    clearX: -999,
    clearY: -999,
    clearAlpha: 0,
    opacity: 0.42,
  };
}

export function stepFrost(
  frost: FrostState,
  dt: number,
  pointerX: number,
  pointerY: number,
  pointerActive: boolean
): void {
  if (pointerActive) {
    frost.clearX = pointerX;
    frost.clearY = pointerY;
    frost.clearAlpha = Math.min(1, frost.clearAlpha + dt * 4);
  } else {
    frost.clearAlpha = Math.max(0, frost.clearAlpha - dt * 0.8);
  }
}

/**
 * Renders restrained translucent procedural frost strictly in viewport bottom
 * corners so text and interactive UI always remain 100% readable.
 */
export function renderCornerFrost(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  frost: FrostState,
  palette: WinterPalette,
  melt: number
): void {
  if (melt <= 0.05) return;
  const r = Math.min(170, width * 0.16);
  const corners = [
    { x: 0, y: height },
    { x: width, y: height },
  ];

  ctx.save();
  for (const c of corners) {
    const dist = Math.hypot(frost.clearX - c.x, frost.clearY - c.y);
    const localSuppress =
      frost.clearAlpha > 0 && dist < r * 1.15
        ? Math.max(0.12, dist / (r * 1.15))
        : 1;
    ctx.globalAlpha = frost.opacity * melt * localSuppress;
    const grad = ctx.createRadialGradient(c.x, c.y, 4, c.x, c.y, r);
    grad.addColorStop(0, palette.frostRim);
    grad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
