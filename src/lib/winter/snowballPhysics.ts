import { collectSnow } from "./accumulation";
import { clampBallToViewport, findSupportBelow } from "./collision";
import { BOTTOM_SURFACE_ID, WINTER_CONFIG } from "./config";
import type { PointerSample, SnowSurfaceRect, SnowSurfaceState, Snowball } from "./types";

export function massFromRadius(radius: number): number {
  return radius * radius * WINTER_CONFIG.massPerRadiusSq;
}

export function radiusFromMass(mass: number, isMobile = false): number {
  const minR = isMobile ? WINTER_CONFIG.minBallRadiusMobile : WINTER_CONFIG.minBallRadius;
  const maxR = isMobile ? WINTER_CONFIG.maxBallRadiusMobile : WINTER_CONFIG.maxBallRadiusDesktop;
  const r = Math.sqrt(Math.max(0, mass) / WINTER_CONFIG.massPerRadiusSq);
  return Math.max(minR, Math.min(maxR, r));
}

export function createSnowball(
  id: string,
  x: number,
  y: number,
  radius: number,
  isMobile = false,
  seed = Math.random() * 1000
): Snowball {
  const maxR = isMobile ? WINTER_CONFIG.maxBallRadiusMobile : WINTER_CONFIG.maxBallRadiusDesktop;
  const minR = isMobile ? WINTER_CONFIG.minBallRadiusMobile : WINTER_CONFIG.minBallRadius;
  const clampedR = Math.max(minR, Math.min(maxR, radius));
  return {
    id,
    x,
    y,
    prevX: x,
    prevY: y,
    vx: 0,
    vy: 0,
    radius: clampedR,
    mass: massFromRadius(clampedR),
    rotation: 0,
    dragging: false,
    collecting: false,
    resting: false,
    surfaceId: null,
    localOffsetX: 0,
    localOffsetY: 0,
    snowmanId: null,
    role: "loose",
    grainSeed: seed,
  };
}

export function growSnowballByMass(
  ball: Snowball,
  addedMass: number,
  isMobile = false
): void {
  if (addedMass <= 0) return;
  const maxR = isMobile ? WINTER_CONFIG.maxBallRadiusMobile : WINTER_CONFIG.maxBallRadiusDesktop;
  const maxMass = massFromRadius(maxR);
  ball.mass = Math.min(maxMass, ball.mass + addedMass);
  ball.radius = radiusFromMass(ball.mass, isMobile);
}

/**
 * Computes capped pointer throw velocity from recent timestamped samples.
 */
export function computeReleaseVelocity(samples: readonly PointerSample[]): { vx: number; vy: number } {
  if (samples.length < 2) return { vx: 0, vy: 0 };
  const last = samples[samples.length - 1];
  // Use samples within the last ~130ms for crisp flick responsiveness
  let first = samples[0];
  for (let i = samples.length - 2; i >= 0; i--) {
    if (last.timeMs - samples[i].timeMs <= 130) {
      first = samples[i];
    } else {
      break;
    }
  }
  const dtSec = (last.timeMs - first.timeMs) / 1000;
  if (dtSec < 0.012) return { vx: 0, vy: 0 };

  let vx = (last.x - first.x) / dtSec;
  let vy = (last.y - first.y) / dtSec;
  const speed = Math.hypot(vx, vy);
  const maxSpeed = WINTER_CONFIG.maxReleaseSpeed;
  if (speed > maxSpeed) {
    const scale = maxSpeed / speed;
    vx *= scale;
    vy *= scale;
  }
  return { vx, vy };
}

/**
 * Attaches a resting snowball to a DOM surface so scrolling carries the ball smoothly.
 */
export function anchorBallToSurface(
  ball: Snowball,
  surfaceId: string,
  supportY: number,
  rects: readonly SnowSurfaceRect[],
  viewportHeight: number
): void {
  ball.surfaceId = surfaceId;
  ball.resting = true;
  ball.vy = 0;
  const sink = Math.min(4, ball.radius * 0.14);
  ball.y = supportY - ball.radius + sink;

  if (surfaceId === BOTTOM_SURFACE_ID) {
    ball.localOffsetX = ball.x;
    ball.localOffsetY = ball.y - viewportHeight;
  } else {
    const rect = rects.find((r) => r.id === surfaceId);
    if (rect) {
      ball.localOffsetX = ball.x - rect.left;
      ball.localOffsetY = ball.y - rect.top;
    }
  }
}

export function syncBallToSurface(
  ball: Snowball,
  rects: readonly SnowSurfaceRect[],
  viewportHeight: number
): boolean {
  if (!ball.resting || !ball.surfaceId) return true;
  if (ball.surfaceId === BOTTOM_SURFACE_ID) {
    ball.x = ball.localOffsetX;
    ball.y = viewportHeight + ball.localOffsetY;
    return true;
  }
  const rect = rects.find((r) => r.id === ball.surfaceId);
  if (!rect) return false;
  ball.x = rect.left + ball.localOffsetX;
  ball.y = rect.top + ball.localOffsetY;
  return true;
}

/**
 * Steps a free (non-dragged, non-snowman) snowball with gravity, rolling snow collection,
 * soft snow damping, and bounded collision detection against surfaces.
 */
export function stepSnowball(
  ball: Snowball,
  dt: number,
  rects: readonly SnowSurfaceRect[],
  surfaces: ReadonlyMap<string, SnowSurfaceState>,
  width: number,
  height: number,
  isMobile: boolean
): void {
  if (ball.dragging || ball.snowmanId !== null) return;

  if (ball.resting) {
    const stillAttached = syncBallToSurface(ball, rects, height);
    if (!stillAttached) {
      ball.resting = false;
      ball.surfaceId = null;
    } else if (Math.abs(ball.vx) < 3) {
      ball.vx = 0;
      return;
    }
  }

  ball.prevX = ball.x;
  ball.prevY = ball.y;

  // Apply gravity when airborne
  if (!ball.resting) {
    ball.vy += WINTER_CONFIG.gravity * dt;
    const drag = Math.pow(WINTER_CONFIG.airDrag, dt * 60);
    ball.vx *= drag;
  } else {
    // High snow rolling friction
    ball.vx *= Math.pow(WINTER_CONFIG.snowFriction, dt * 10);
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.rotation += (ball.vx * dt) / Math.max(4, ball.radius);

  // If rolling across a snow surface, gently pick up snow and grow
  if (ball.resting && ball.surfaceId && Math.abs(ball.vx) > 12) {
    const state = surfaces.get(ball.surfaceId);
    if (state) {
      const localX =
        ball.surfaceId === BOTTOM_SURFACE_ID
          ? ball.x
          : ball.x - (rects.find((r) => r.id === ball.surfaceId)?.left ?? 0);
      if (localX < 2 || localX > state.width - 2) {
        // Rolled off card edge!
        ball.resting = false;
        ball.surfaceId = null;
      } else {
        const picked = collectSnow(state, localX, Math.max(5, ball.radius * 0.45), 0.12);
        if (picked > 0) {
          growSnowballByMass(ball, picked * WINTER_CONFIG.collectRateMultiplier * 0.6, isMobile);
        }
      }
    }
  }

  clampBallToViewport(ball, width, height);

  // Detect landing on supporting surfaces
  if (!ball.resting && ball.vy >= 0) {
    const hit = findSupportBelow(ball.x, ball.prevY, ball.radius, rects, surfaces, height);
    const sink = Math.min(4, ball.radius * 0.14);
    const restY = hit.supportY - ball.radius + sink;
    if (ball.y >= restY) {
      ball.y = restY;
      if (ball.vy > 130) {
        ball.vy = -ball.vy * WINTER_CONFIG.snowRestitution;
        ball.vx *= 0.68;
      } else {
        anchorBallToSurface(ball, hit.surfaceId, hit.supportY, rects, height);
        ball.vx *= 0.52;
        if (Math.abs(ball.vx) < 8) ball.vx = 0;
      }
    }
  } else if (ball.resting && ball.surfaceId) {
    const rect =
      ball.surfaceId === BOTTOM_SURFACE_ID
        ? null
        : rects.find((r) => r.id === ball.surfaceId);
    if (ball.surfaceId !== BOTTOM_SURFACE_ID && (!rect || ball.x < rect.left + 2 || ball.x > rect.right - 2)) {
      ball.resting = false;
      ball.surfaceId = null;
    } else if (Math.abs(ball.vx) < 6) {
      ball.vx = 0;
    }
  }
}
