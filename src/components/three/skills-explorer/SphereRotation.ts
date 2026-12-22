import * as THREE from "three";
import { DEFAULT_ORIENTATION, SPHERE_PHYSICS } from "./constants";
import type {
  PositionedSkill,
  ProjectedSkillNode,
  Quat,
  SkillConnectionEdge,
  Vec3,
} from "./types";

const FRONT_DIRECTION = new THREE.Vector3(0, 0, 1);
const AXIS_X = new THREE.Vector3(1, 0, 0);
const AXIS_Y = new THREE.Vector3(0, 1, 0);

// Reusable scratch objects to prevent per-frame allocations.
const _qDeltaX = new THREE.Quaternion();
const _qDeltaY = new THREE.Quaternion();
const _qTarget = new THREE.Quaternion();
const _qAlign = new THREE.Quaternion();
const _vec = new THREE.Vector3();

export function createInitialQuaternion(): Quat {
  const euler = new THREE.Euler(
    DEFAULT_ORIENTATION.pitchRad,
    DEFAULT_ORIENTATION.yawRad,
    0,
    "YXZ"
  );
  const q = new THREE.Quaternion().setFromEuler(euler).normalize();
  return { x: q.x, y: q.y, z: q.z, w: q.w };
}

export function sanitizeQuaternion(q: THREE.Quaternion): THREE.Quaternion {
  if (
    !Number.isFinite(q.x) ||
    !Number.isFinite(q.y) ||
    !Number.isFinite(q.z) ||
    !Number.isFinite(q.w)
  ) {
    q.set(0, 0, 0, 1);
    return q;
  }
  const lenSq = q.lengthSq();
  if (lenSq < 1e-8) {
    q.set(0, 0, 0, 1);
    return q;
  }
  return q.normalize();
}

export function applyAngularStep(
  q: THREE.Quaternion,
  velX: number,
  velY: number,
  dt: number
): THREE.Quaternion {
  const safeDt = Math.min(Math.max(dt, 0), 0.05);
  const angleX = velX * safeDt;
  const angleY = velY * safeDt;
  if (angleX === 0 && angleY === 0) return q;

  _qDeltaY.setFromAxisAngle(AXIS_Y, angleY);
  _qDeltaX.setFromAxisAngle(AXIS_X, angleX);
  // Pre-multiply so rotation follows screen-space horizontal/vertical drag intuitively.
  q.premultiply(_qDeltaY).premultiply(_qDeltaX);
  return sanitizeQuaternion(q);
}

export function applyDragDelta(
  q: THREE.Quaternion,
  dxPx: number,
  dyPx: number,
  sensitivity: number = SPHERE_PHYSICS.dragSensitivity
): { velX: number; velY: number } {
  const angleY = dxPx * sensitivity;
  const angleX = dyPx * sensitivity;
  _qDeltaY.setFromAxisAngle(AXIS_Y, angleY);
  _qDeltaX.setFromAxisAngle(AXIS_X, angleX);
  q.premultiply(_qDeltaY).premultiply(_qDeltaX);
  sanitizeQuaternion(q);

  const clampedX = Math.max(
    -SPHERE_PHYSICS.maxAngularVelocity,
    Math.min(SPHERE_PHYSICS.maxAngularVelocity, angleX * 26)
  );
  const clampedY = Math.max(
    -SPHERE_PHYSICS.maxAngularVelocity,
    Math.min(SPHERE_PHYSICS.maxAngularVelocity, angleY * 26)
  );
  return { velX: clampedX, velY: clampedY };
}

export function dampVelocity(
  velX: number,
  velY: number,
  dt: number,
  damping: number = SPHERE_PHYSICS.inertiaDamping
): { velX: number; velY: number; sleeping: boolean } {
  const safeDt = Math.min(Math.max(dt, 0), 0.05);
  const factor = Math.exp(-damping * safeDt);
  let nx = velX * factor;
  let ny = velY * factor;
  if (Math.abs(nx) < SPHERE_PHYSICS.inertiaEpsilon) nx = 0;
  if (Math.abs(ny) < SPHERE_PHYSICS.inertiaEpsilon) ny = 0;
  return {
    velX: nx,
    velY: ny,
    sleeping: nx === 0 && ny === 0,
  };
}

/**
 * Computes the quaternion that brings `localPos` smoothly to the viewer-facing +Z pole.
 */
export function computeFocusQuaternion(localPos: Vec3): THREE.Quaternion {
  _vec.set(localPos.x, localPos.y, localPos.z);
  if (_vec.lengthSq() < 1e-6) return new THREE.Quaternion();
  _vec.normalize();
  _qAlign.setFromUnitVectors(_vec, FRONT_DIRECTION);
  // Blend out extreme roll by reconstructing look-like upright quaternion gently if valid
  return sanitizeQuaternion(_qAlign.clone());
}

export function slerpTowardFocus(
  current: THREE.Quaternion,
  target: THREE.Quaternion,
  dt: number,
  speed: number = SPHERE_PHYSICS.focusSlerpSpeed
): boolean {
  const safeDt = Math.min(Math.max(dt, 0), 0.05);
  const dot = Math.abs(current.dot(target));
  if (dot > 0.9997) {
    current.copy(target);
    return true;
  }
  const alpha = 1 - Math.exp(-speed * safeDt);
  _qTarget.copy(target);
  current.slerp(_qTarget, alpha);
  sanitizeQuaternion(current);
  return false;
}

export function projectNodes(
  positioned: readonly PositionedSkill[],
  quaternion: THREE.Quaternion,
  centerX: number,
  centerY: number,
  radiusPx: number,
  cameraDistance: number = SPHERE_PHYSICS.cameraDistance
): ProjectedSkillNode[] {
  const result: ProjectedSkillNode[] = new Array(positioned.length);

  for (let i = 0; i < positioned.length; i++) {
    const item = positioned[i];
    _vec
      .set(item.basePosition.x, item.basePosition.y, item.basePosition.z)
      .applyQuaternion(quaternion);

    const persp = cameraDistance / Math.max(0.6, cameraDistance - _vec.z);
    const sx = centerX + _vec.x * radiusPx * persp;
    const sy = centerY - _vec.y * radiusPx * persp;
    const depth = Math.max(0, Math.min(1, (_vec.z + 1) * 0.5));
    const scale = 0.66 + depth * 0.44;
    const opacity = 0.34 + depth * 0.66;
    const zIndex = Math.round(depth * 100) + 1;

    result[i] = {
      item,
      wx: _vec.x,
      wy: _vec.y,
      wz: _vec.z,
      sx,
      sy,
      depth,
      scale,
      opacity,
      zIndex,
    };
  }

  return result;
}

export function projectEdges(
  edgePairs: ReadonlyArray<[string, string]>,
  projected: readonly ProjectedSkillNode[],
  centerX: number,
  centerY: number,
  highlightedId: string | null
): SkillConnectionEdge[] {
  if (edgePairs.length === 0 || projected.length < 2) return [];

  const lookup = new Map<string, ProjectedSkillNode>();
  for (const node of projected) {
    lookup.set(node.item.id, node);
  }

  const edges: SkillConnectionEdge[] = [];
  for (const [fromId, toId] of edgePairs) {
    const a = lookup.get(fromId);
    const b = lookup.get(toId);
    if (!a || !b) continue;

    const avgDepth = (a.depth + b.depth) * 0.5;
    const active = highlightedId !== null && (fromId === highlightedId || toId === highlightedId);

    // Push curve slightly outward from the sphere center for a refined orbital arc look.
    const mx = (a.sx + b.sx) * 0.5;
    const my = (a.sy + b.sy) * 0.5;
    const vx = mx - centerX;
    const vy = my - centerY;
    const curveFactor = 0.14;
    const cx = mx + vx * curveFactor;
    const cy = my + vy * curveFactor;

    const opacity = active
      ? 0.58
      : Math.max(0.05, 0.06 + avgDepth * 0.18);

    edges.push({
      fromId,
      toId,
      x1: a.sx,
      y1: a.sy,
      x2: b.sx,
      y2: b.sy,
      cx,
      cy,
      opacity,
      active,
    });
  }

  return edges;
}
