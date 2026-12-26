import type { SnowSurfaceRect, WinterPalette } from "./types";

export interface Icicle {
  id: string;
  surfaceId: string;
  localX: number;
  length: number;
  maxLength: number;
  width: number;
  broken: boolean;
  regrowDelay: number;
}

export interface IceShard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  rotVel: number;
  life: number;
  maxLife: number;
  active: boolean;
}

export function syncIciclesForSurfaces(
  icicles: Icicle[],
  rects: readonly SnowSurfaceRect[],
  rng: () => number,
  maxIcicles = 16
): void {
  const existingIds = new Set(icicles.map((i) => i.surfaceId));
  for (const rect of rects) {
    if (rect.isBottomBank || !rect.visible || rect.width < 120) continue;
    if (existingIds.has(rect.id) || icicles.length >= maxIcicles) continue;
    // Place 1–2 subtle edge icicles strictly near outer corners (never over centered text)
    const offsets = [18 + rng() * 24, rect.width - 18 - rng() * 24];
    for (const lx of offsets) {
      if (icicles.length >= maxIcicles) break;
      const maxLen = 10 + rng() * 14;
      icicles.push({
        id: `icicle-${rect.id}-${Math.round(lx)}`,
        surfaceId: rect.id,
        localX: lx,
        length: maxLen * 0.45,
        maxLength: maxLen,
        width: 4.5 + rng() * 2.5,
        broken: false,
        regrowDelay: 0,
      });
    }
    existingIds.add(rect.id);
  }
}

export function stepIciclesAndShards(
  icicles: Icicle[],
  shards: IceShard[],
  dt: number
): void {
  for (const ic of icicles) {
    if (ic.broken) {
      ic.regrowDelay -= dt;
      if (ic.regrowDelay <= 0) {
        ic.broken = false;
        ic.length = 2;
      }
    } else if (ic.length < ic.maxLength) {
      ic.length = Math.min(ic.maxLength, ic.length + dt * 1.4);
    }
  }

  for (const s of shards) {
    if (!s.active) continue;
    s.life += dt;
    if (s.life >= s.maxLife) {
      s.active = false;
      continue;
    }
    s.vy += 680 * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.rotation += s.rotVel * dt;
  }
}

export function breakIcicleAt(
  ic: Icicle,
  worldX: number,
  worldY: number,
  shards: IceShard[],
  rng: () => number
): boolean {
  if (ic.broken || ic.length < 4) return false;
  ic.broken = true;
  ic.regrowDelay = 12;
  let spawned = 0;
  for (const s of shards) {
    if (s.active) continue;
    s.x = worldX + (rng() - 0.5) * 4;
    s.y = worldY + rng() * ic.length * 0.6;
    s.vx = (rng() - 0.5) * 90;
    s.vy = -20 + rng() * 60;
    s.size = 2 + rng() * 3.5;
    s.rotation = rng() * Math.PI * 2;
    s.rotVel = (rng() - 0.5) * 10;
    s.life = 0;
    s.maxLife = 0.45 + rng() * 0.35;
    s.active = true;
    spawned++;
    if (spawned >= 4) break;
  }
  return true;
}

export function renderIciclesAndShards(
  ctx: CanvasRenderingContext2D,
  icicles: readonly Icicle[],
  shards: readonly IceShard[],
  rects: readonly SnowSurfaceRect[],
  palette: WinterPalette,
  melt: number
): void {
  if (melt <= 0.02) return;
  const rectMap = new Map(rects.map((r) => [r.id, r]));

  ctx.save();
  for (const ic of icicles) {
    if (ic.broken || ic.length <= 1) continue;
    const rect = rectMap.get(ic.surfaceId);
    if (!rect || !rect.visible) continue;
    const x = rect.left + ic.localX;
    const y = rect.bottom - 1;
    const hw = ic.width * 0.5;

    ctx.globalAlpha = 0.62 * melt;
    ctx.beginPath();
    ctx.moveTo(x - hw, y);
    ctx.lineTo(x + hw, y);
    ctx.lineTo(x, y + ic.length * melt);
    ctx.closePath();

    const grad = ctx.createLinearGradient(x, y, x, y + ic.length);
    grad.addColorStop(0, palette.snowHighlight);
    grad.addColorStop(0.65, palette.frostRim);
    grad.addColorStop(1, palette.flakeAlt);
    ctx.fillStyle = grad;
    ctx.fill();
  }

  for (const s of shards) {
    if (!s.active) continue;
    ctx.save();
    ctx.globalAlpha = (1 - s.life / s.maxLife) * 0.78 * melt;
    ctx.translate(s.x, s.y);
    ctx.rotate(s.rotation);
    ctx.fillStyle = palette.snowHighlight;
    ctx.beginPath();
    ctx.moveTo(0, -s.size);
    ctx.lineTo(s.size * 0.55, s.size);
    ctx.lineTo(-s.size * 0.55, s.size * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
