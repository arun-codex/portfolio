import { depositSnow, sampleSnowDepth } from "./accumulation";
import { BOTTOM_SURFACE_ID, WINTER_CONFIG } from "./config";
import type { SnowSurfaceRect, SnowSurfaceState, Snowball, Snowflake } from "./types";

function makeFlake(
  width: number,
  height: number,
  rng: () => number,
  spawnAtTop: boolean
): Snowflake {
  const layerRoll = rng();
  const layer: 0 | 1 | 2 = layerRoll < 0.48 ? 0 : layerRoll < 0.85 ? 1 : 2;
  const radius =
    layer === 0
      ? 0.55 + rng() * 0.75
      : layer === 1
      ? 1.05 + rng() * 1.15
      : 1.85 + rng() * 1.35;
  const speedY =
    layer === 0
      ? 14 + rng() * 10
      : layer === 1
      ? 24 + rng() * 14
      : 32 + rng() * 12;
  const opacity =
    layer === 0
      ? 0.22 + rng() * 0.22
      : layer === 1
      ? 0.42 + rng() * 0.28
      : 0.56 + rng() * 0.28;

  return {
    x: rng() * width,
    y: spawnAtTop ? -radius - rng() * 36 : rng() * height,
    radius,
    speedY,
    speedX: (rng() - 0.5) * 14,
    opacity,
    swayOffset: rng() * Math.PI * 2,
    swayFreq: 0.45 + rng() * 0.85,
    layer,
    active: true,
  };
}

export function createSnowflakes(
  count: number,
  width: number,
  height: number,
  rng: () => number = Math.random
): Snowflake[] {
  return Array.from({ length: count }, () => makeFlake(width, height, rng, false));
}

export function resizeSnowflakePool(
  flakes: Snowflake[],
  targetCount: number,
  width: number,
  height: number,
  rng: () => number = Math.random
): void {
  while (flakes.length < targetCount) {
    flakes.push(makeFlake(width, height, rng, false));
  }
  if (flakes.length > targetCount) {
    flakes.length = targetCount;
  }
}

export function stepSnowfall(
  flakes: Snowflake[],
  dt: number,
  elapsedSec: number,
  width: number,
  height: number,
  rects: readonly SnowSurfaceRect[],
  surfaces: ReadonlyMap<string, SnowSurfaceState>,
  pointerX: number,
  pointerY: number,
  pointerVx: number,
  pointerVy: number,
  pointerActive: boolean,
  heldBall: Snowball | null,
  onFlakeHitHeldBall: (() => void) | null,
  rng: () => number = Math.random
): void {
  const windBase = Math.sin(elapsedSec * 0.22) * 10 + Math.cos(elapsedSec * 0.09) * 5;
  const windRadius = WINTER_CONFIG.cursorWindRadius;
  const windRadiusSq = windRadius * windRadius;

  for (const f of flakes) {
    const prevY = f.y;
    const sway = Math.sin(elapsedSec * f.swayFreq + f.swayOffset) * (7 + f.layer * 4.5);
    let pushX = 0;
    let pushY = 0;

    // Gentle cursor wind pushing nearby flakes aside
    if (pointerActive && (Math.abs(pointerVx) > 25 || Math.abs(pointerVy) > 25)) {
      const dx = f.x - pointerX;
      const dy = f.y - pointerY;
      const distSq = dx * dx + dy * dy;
      if (distSq > 1 && distSq < windRadiusSq) {
        const dist = Math.sqrt(distSq);
        const falloff = 1 - dist / windRadius;
        const speedMag = Math.min(260, Math.hypot(pointerVx, pointerVy));
        const scale = falloff * falloff * (0.45 + f.layer * 0.25);
        pushX = (dx / dist) * speedMag * scale * 0.45 + pointerVx * falloff * 0.14;
        pushY = (dy / dist) * speedMag * scale * 0.22;
      }
    }

    f.x += (f.speedX + windBase + sway + pushX) * dt;
    f.y += Math.max(8, f.speedY + pushY) * dt;

    // Wrap horizontally cleanly outside edges
    if (f.x > width + f.radius + 6) f.x = -f.radius - 4;
    else if (f.x < -f.radius - 6) f.x = width + f.radius + 4;

    // Held snowball collects small bonus snow when falling flakes touch it
    if (heldBall && heldBall.dragging) {
      const bdx = f.x - heldBall.x;
      const bdy = f.y - heldBall.y;
      const hitR = heldBall.radius + f.radius + 2;
      if (bdx * bdx + bdy * bdy <= hitR * hitR) {
        onFlakeHitHeldBall?.();
        const respawn = makeFlake(width, height, rng, true);
        Object.assign(f, respawn);
        continue;
      }
    }

    // Collide with visible DOM card surfaces (accumulate naturally where flakes land)
    let landed = false;
    if (f.layer >= 1 || rng() < 0.45) {
      for (const rect of rects) {
        if (!rect.visible || rect.isBottomBank) continue;
        if (f.x < rect.left + 4 || f.x > rect.right - 4) continue;
        const state = surfaces.get(rect.id);
        if (!state) continue;
        const snowTopY = rect.top - sampleSnowDepth(state, f.x - rect.left);
        if (prevY <= snowTopY + 3 && f.y + f.radius >= snowTopY) {
          depositSnow(state, f.x - rect.left, f.radius * 0.34);
          landed = true;
          break;
        }
      }
    }

    if (landed) {
      Object.assign(f, makeFlake(width, height, rng, true));
      continue;
    }

    // Bottom snowbank collision
    const bottomState = surfaces.get(BOTTOM_SURFACE_ID);
    const bankY = bottomState ? height - sampleSnowDepth(bottomState, f.x) : height;
    if (f.y + f.radius >= bankY) {
      if (bottomState) {
        depositSnow(bottomState, f.x, f.radius * 0.3);
      }
      Object.assign(f, makeFlake(width, height, rng, true));
    } else if (f.y > height + 12) {
      Object.assign(f, makeFlake(width, height, rng, true));
    }
  }
}
