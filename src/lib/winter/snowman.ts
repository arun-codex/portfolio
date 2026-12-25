import { depositSnow } from "./accumulation";
import { isValidStackCandidate } from "./collision";
import { BOTTOM_SURFACE_ID, WINTER_CONFIG } from "./config";
import type { SnowSurfaceRect, SnowSurfaceState, Snowball, Snowman } from "./types";

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function getSnowmanBalls(snowman: Snowman, balls: readonly Snowball[]): Snowball[] {
  const result: Snowball[] = [];
  for (const id of snowman.ballIds) {
    const b = balls.find((item) => item.id === id);
    if (b) result.push(b);
  }
  return result;
}

/**
 * Computes exact stacked vertical positions from the base snowball upward
 * so snowballs touch snugly with gentle natural compression (never floating).
 */
export function layoutSnowmanStack(
  snowman: Snowman,
  balls: readonly Snowball[]
): void {
  const stack = getSnowmanBalls(snowman, balls);
  if (stack.length === 0) return;

  const base = stack[0];
  let prevX = base.x;
  let prevY = base.y;
  let prevR = base.radius;

  for (let i = 1; i < stack.length; i++) {
    const curr = stack[i];
    const wobbleOffset = snowman.wobbleAngle * (i * prevR * 0.42);
    curr.x = prevX + wobbleOffset;
    const overlap = Math.min(curr.radius * 0.24, prevR * 0.22);
    curr.y = prevY - prevR - curr.radius + overlap;
    curr.vx = 0;
    curr.vy = 0;
    curr.resting = base.resting;
    curr.surfaceId = base.surfaceId;
    prevX = curr.x;
    prevY = curr.y;
    prevR = curr.radius;
  }
}

export function tryStackDroppedBall(
  dropped: Snowball,
  balls: Snowball[],
  snowmen: Snowman[],
  nextSnowmanId: () => string,
  maxSnowmen: number,
  rng: () => number = Math.random
): { createdSnowman: Snowman | null; upgradedSnowman: Snowman | null } {
  if (dropped.snowmanId !== null) {
    return { createdSnowman: null, upgradedSnowman: null };
  }

  // First try upgrading an existing 2-ball snowman into a 3-ball snowman
  for (const man of snowmen) {
    if (man.ballIds.length >= 3) continue;
    const stack = getSnowmanBalls(man, balls);
    const topBall = stack[stack.length - 1];
    if (!topBall) continue;
    if (isValidStackCandidate(dropped, topBall)) {
      topBall.role = "middle";
      dropped.snowmanId = man.id;
      dropped.role = "head";
      dropped.vx = 0;
      dropped.vy = 0;
      dropped.resting = true;
      dropped.surfaceId = man.surfaceId;
      man.ballIds.push(dropped.id);
      man.settleTimer = 0.45;
      man.wobbleVel += (dropped.x - topBall.x) * 0.08;
      man.faceReveal = 0.35;
      layoutSnowmanStack(man, balls);
      return { createdSnowman: null, upgradedSnowman: man };
    }
  }

  // Otherwise try forming a new 2-ball snowman on any resting loose snowball
  if (snowmen.length >= maxSnowmen) {
    return { createdSnowman: null, upgradedSnowman: null };
  }

  let bestTarget: Snowball | null = null;
  let bestDist = Infinity;

  for (const candidate of balls) {
    if (candidate.id === dropped.id || candidate.snowmanId !== null) continue;
    if (!isValidStackCandidate(dropped, candidate)) continue;
    const dist = Math.abs(dropped.x - candidate.x);
    if (dist < bestDist) {
      bestDist = dist;
      bestTarget = candidate;
    }
  }

  if (!bestTarget) {
    return { createdSnowman: null, upgradedSnowman: null };
  }

  const id = nextSnowmanId();
  const scarfIdx = Math.floor(rng() * WINTER_CONFIG.scarfColors.length);
  const man: Snowman = {
    id,
    surfaceId: bestTarget.surfaceId,
    ballIds: [bestTarget.id, dropped.id],
    scarfColor: WINTER_CONFIG.scarfColors[scarfIdx],
    seed: Math.floor(rng() * 100000),
    wobbleAngle: clamp((dropped.x - bestTarget.x) * 0.008, -0.14, 0.14),
    wobbleVel: 0,
    headTilt: 0,
    headTiltTarget: 0,
    lookX: 0,
    lookY: 0,
    blinkTimer: 2.2 + rng() * 3.5,
    blinkProgress: 0,
    waveTimer: 0.9,
    settleTimer: 0.5,
    scaleY: 0.88,
    faceReveal: 0,
    lastClickTimeMs: 0,
  };

  bestTarget.snowmanId = id;
  bestTarget.role = "base";
  bestTarget.resting = true;
  bestTarget.vx = 0;
  bestTarget.vy = 0;

  dropped.snowmanId = id;
  dropped.role = "head";
  dropped.resting = true;
  dropped.surfaceId = bestTarget.surfaceId;
  dropped.vx = 0;
  dropped.vy = 0;

  snowmen.push(man);
  layoutSnowmanStack(man, balls);

  return { createdSnowman: man, upgradedSnowman: null };
}

/**
 * Detaches the head of a snowman back into a loose draggable snowball.
 * A 2-ball snowman dissolves back into two independent snowballs;
 * a 3-ball snowman gracefully steps down into a 2-ball snowman!
 */
export function detachSnowmanHead(
  snowman: Snowman,
  balls: Snowball[],
  snowmen: Snowman[]
): Snowball | null {
  if (snowman.ballIds.length < 2) return null;
  const headId = snowman.ballIds.pop();
  const headBall = balls.find((b) => b.id === headId);
  if (!headBall) return null;

  headBall.snowmanId = null;
  headBall.role = "loose";
  headBall.resting = false;

  if (snowman.ballIds.length === 1) {
    // Remaining single ball returns to a normal resting snowball
    const base = balls.find((b) => b.id === snowman.ballIds[0]);
    if (base) {
      base.snowmanId = null;
      base.role = "loose";
    }
    const idx = snowmen.findIndex((m) => m.id === snowman.id);
    if (idx !== -1) snowmen.splice(idx, 1);
  } else {
    // 3-ball stepped down to 2-ball: promote middle ball to head
    const newTop = balls.find((b) => b.id === snowman.ballIds[snowman.ballIds.length - 1]);
    if (newTop) newTop.role = "head";
    snowman.wobbleVel += 0.7;
    layoutSnowmanStack(snowman, balls);
  }

  return headBall;
}

/**
 * Destroys a snowman cleanly, returning its snow mass onto nearby valid surfaces
 * so visitors can collect and rebuild without waiting.
 */
export function destroySnowman(
  snowman: Snowman,
  balls: Snowball[],
  snowmen: Snowman[],
  rects: readonly SnowSurfaceRect[],
  surfaces: ReadonlyMap<string, SnowSurfaceState>,
  viewportHeight: number
): { removedBalls: Snowball[]; totalMass: number } {
  const removedBalls: Snowball[] = [];
  let totalMass = 0;

  for (const id of snowman.ballIds) {
    const idx = balls.findIndex((b) => b.id === id);
    if (idx !== -1) {
      const [ball] = balls.splice(idx, 1);
      removedBalls.push(ball);
      totalMass += ball.mass;
    }
  }

  const mIdx = snowmen.findIndex((m) => m.id === snowman.id);
  if (mIdx !== -1) snowmen.splice(mIdx, 1);

  // Return snow mass to the supporting surface (or bottom bank if off-card)
  const targetSurfaceId = snowman.surfaceId ?? BOTTOM_SURFACE_ID;
  const surface = surfaces.get(targetSurfaceId) ?? surfaces.get(BOTTOM_SURFACE_ID);
  if (surface && removedBalls.length > 0) {
    const baseBall = removedBalls[0];
    const originLeft =
      targetSurfaceId === BOTTOM_SURFACE_ID
        ? 0
        : rects.find((r) => r.id === targetSurfaceId)?.left ?? 0;
    const localCenter = clamp(baseBall.x - originLeft, 4, surface.width - 4);
    const depositPerSpot = Math.max(1.5, Math.min(8, totalMass / 38));
    for (let s = -3; s <= 3; s++) {
      depositSnow(surface, localCenter + s * 10, depositPerSpot * (1 - Math.abs(s) * 0.2));
    }
  }

  void viewportHeight;
  return { removedBalls, totalMass };
}

export function triggerSnowmanClickReaction(man: Snowman): void {
  man.wobbleVel += man.wobbleAngle >= 0 ? -1.45 : 1.45;
  man.waveTimer = 1.05;
  man.scaleY = 0.92;
}

export function stepSnowman(
  man: Snowman,
  balls: readonly Snowball[],
  dt: number,
  pointerX: number,
  pointerY: number,
  pointerActive: boolean,
  rng: () => number = Math.random
): void {
  // Spring-damped wobble
  const k = 32;
  const damp = Math.pow(0.08, dt);
  man.wobbleVel += -k * man.wobbleAngle * dt;
  man.wobbleVel *= damp;
  man.wobbleAngle += man.wobbleVel * dt;
  if (Math.abs(man.wobbleAngle) < 0.001 && Math.abs(man.wobbleVel) < 0.005) {
    man.wobbleAngle = 0;
    man.wobbleVel = 0;
  }

  // Smooth squash-and-stretch settle
  man.scaleY += (1 - man.scaleY) * Math.min(1, dt * 11);
  if (man.settleTimer > 0) man.settleTimer = Math.max(0, man.settleTimer - dt);
  if (man.waveTimer > 0) man.waveTimer = Math.max(0, man.waveTimer - dt);
  if (man.faceReveal < 1) man.faceReveal = Math.min(1, man.faceReveal + dt * 3.4);

  // Subtle natural blinking
  man.blinkTimer -= dt;
  if (man.blinkTimer <= 0) {
    man.blinkProgress = 1;
    man.blinkTimer = 2.8 + rng() * 3.8;
  } else if (man.blinkProgress > 0) {
    man.blinkProgress = Math.max(0, man.blinkProgress - dt * 7.5);
  }

  // Subtle cursor eye tracking and gentle head tilt
  const stack = getSnowmanBalls(man, balls);
  const head = stack[stack.length - 1];
  if (head && pointerActive) {
    const dx = pointerX - head.x;
    const dy = pointerY - head.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 240 && dist > 1) {
      const influence = 1 - dist / 240;
      const targetLX = (dx / dist) * influence * 1.45;
      const targetLY = (dy / dist) * influence * 1.1;
      man.lookX += (targetLX - man.lookX) * Math.min(1, dt * 7);
      man.lookY += (targetLY - man.lookY) * Math.min(1, dt * 7);
      man.headTiltTarget = clamp((dx / 240) * 0.14 * influence, -0.14, 0.14);
    } else {
      man.lookX *= Math.pow(0.05, dt);
      man.lookY *= Math.pow(0.05, dt);
      man.headTiltTarget = 0;
    }
  } else {
    man.lookX *= Math.pow(0.05, dt);
    man.lookY *= Math.pow(0.05, dt);
    man.headTiltTarget = 0;
  }
  man.headTilt += (man.headTiltTarget - man.headTilt) * Math.min(1, dt * 8);

  layoutSnowmanStack(man, balls);
}
