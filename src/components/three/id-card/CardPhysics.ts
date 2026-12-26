import {
  DEFAULT_PHYSICS_CONFIG,
  INTERACTION_CONFIG,
  RETRACTABLE_LANYARD_CONFIG,
} from "./constants";
import type {
  CardPhysicsConfig,
  CardPhysicsSnapshot,
  Vec3,
  VerletNode,
  ViewportBounds,
} from "./types";

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function isFiniteVec(v: Vec3): boolean {
  return Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z);
}

/**
 * Soft elastic resistance near physical viewport edges so the card can reach
 * every corner without getting lost offscreen.
 */
function applySoftEdgeBounds(value: number, min: number, max: number, pad: number): number {
  if (value < min) {
    const overshoot = min - value;
    return min - pad * (1 - Math.exp(-overshoot / Math.max(0.2, pad)));
  }
  if (value > max) {
    const overshoot = value - max;
    return max + pad * (1 - Math.exp(-overshoot / Math.max(0.2, pad)));
  }
  return value;
}

/**
 * Deterministic fixed-timestep Verlet / Position-Based Dynamics solver for the
 * unrestricted suspended ID card and retractable woven lanyard.
 *
 * Features:
 * - Dynamic retractable strap length for viewport-wide dragging
 * - Exact grab-offset preservation & corner-torque rotational response
 * - Smooth retractable return with gravity, pendulum swing & throw momentum
 * - Strict clip-to-card inextensibility & NaN recovery
 * - Sleep/wake optimization for near-zero idle CPU/GPU usage
 */
export class CardPhysicsEngine {
  readonly config: CardPhysicsConfig;
  readonly strapNodes: VerletNode[] = [];
  readonly cardNode: VerletNode;

  private accumulator = 0;
  private tiltZ = 0;
  private tiltX = 0;
  private angVelZ = 0;
  private angVelX = 0;

  private flipAngle = 0;
  private flipTargetAngle = 0;
  private flipVel = 0;
  private isFlipped = false;

  private isDragging = false;
  private dragTarget: Vec3 = { x: 0, y: 0, z: 0 };
  private dragGrabOffset: Vec3 = { x: 0, y: 0, z: 0 };
  private grabLocalOffset: Vec3 = { x: 0, y: 0, z: 0 };
  private lastDragTarget: Vec3 = { x: 0, y: 0, z: 0 };
  private currentSegmentLength: number;

  private sleepCounter = 0;
  private sleeping = false;

  constructor(partial?: Partial<CardPhysicsConfig>) {
    this.config = {
      ...DEFAULT_PHYSICS_CONFIG,
      ...partial,
      anchor: { ...(partial?.anchor ?? DEFAULT_PHYSICS_CONFIG.anchor) },
    };
    this.currentSegmentLength = this.config.segmentLength;

    const { anchor, strapSegments, segmentLength, pivotToCenter } = this.config;

    for (let i = 0; i <= strapSegments; i++) {
      const y = anchor.y - i * segmentLength;
      this.strapNodes.push({
        x: anchor.x,
        y,
        z: anchor.z,
        oldX: anchor.x,
        oldY: y,
        oldZ: anchor.z,
        pinned: i === 0,
      });
    }

    const clipY = anchor.y - strapSegments * segmentLength;
    const cardY = clipY - pivotToCenter;
    this.cardNode = {
      x: anchor.x,
      y: cardY,
      z: anchor.z,
      oldX: anchor.x,
      oldY: cardY,
      oldZ: anchor.z,
      pinned: false,
    };
  }

  /**
   * Synchronizes the lanyard anchor with the live viewport position of the
   * layout placeholder. When `shiftBodies` is true (e.g. page scrolling while
   * idle), shifts the card and strap seamlessly with zero visual drift.
   */
  setAnchor(x: number, y: number, z = 0, shiftBodies = false): void {
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return;
    const dx = x - this.config.anchor.x;
    const dy = y - this.config.anchor.y;
    const dz = z - this.config.anchor.z;

    this.config.anchor.x = x;
    this.config.anchor.y = y;
    this.config.anchor.z = z;

    if (shiftBodies && !this.isDragging && (dx !== 0 || dy !== 0 || dz !== 0)) {
      for (let i = 1; i < this.strapNodes.length; i++) {
        const n = this.strapNodes[i];
        n.x += dx;
        n.y += dy;
        n.z += dz;
        n.oldX += dx;
        n.oldY += dy;
        n.oldZ += dz;
      }
      this.cardNode.x += dx;
      this.cardNode.y += dy;
      this.cardNode.z += dz;
      this.cardNode.oldX += dx;
      this.cardNode.oldY += dy;
      this.cardNode.oldZ += dz;
    }

    const a0 = this.strapNodes[0];
    a0.x = x;
    a0.y = y;
    a0.z = z;
    a0.oldX = x;
    a0.oldY = y;
    a0.oldZ = z;
  }

  /**
   * Gives the card a restrained natural initial swing on first reveal.
   */
  applyInitialSwing(degrees: number = INTERACTION_CONFIG.initialSwingDeg): void {
    const rad = (degrees * Math.PI) / 180;
    const totalLen =
      this.config.strapSegments * this.config.segmentLength + this.config.pivotToCenter;
    const { anchor } = this.config;
    this.currentSegmentLength = this.config.segmentLength;

    for (let i = 1; i < this.strapNodes.length; i++) {
      const frac = i / this.strapNodes.length;
      const len = i * this.config.segmentLength;
      const x = anchor.x + Math.sin(rad * frac * 0.85) * len;
      const y = anchor.y - Math.cos(rad * frac * 0.85) * len;
      const node = this.strapNodes[i];
      node.x = x;
      node.y = y;
      node.z = anchor.z;
      node.oldX = x;
      node.oldY = y;
      node.oldZ = anchor.z;
    }

    this.cardNode.x = anchor.x + Math.sin(rad) * totalLen;
    this.cardNode.y = anchor.y - Math.cos(rad) * totalLen;
    this.cardNode.z = anchor.z;
    this.cardNode.oldX = this.cardNode.x - 0.008;
    this.cardNode.oldY = this.cardNode.y;
    this.cardNode.oldZ = anchor.z + 0.003;
    this.tiltZ = -rad * 0.65;
    this.angVelZ = 0;
    this.wake();
  }

  wake(): void {
    this.sleeping = false;
    this.sleepCounter = 0;
  }

  isSleeping(): boolean {
    return this.sleeping && !this.isDragging;
  }

  getIsFlipped(): boolean {
    return this.isFlipped;
  }

  getIsDragging(): boolean {
    return this.isDragging;
  }

  getCurrentSegmentLength(): number {
    return this.currentSegmentLength;
  }

  startDrag(worldPoint: Vec3): void {
    this.isDragging = true;
    const offsetX = this.cardNode.x - worldPoint.x;
    const offsetY = this.cardNode.y - worldPoint.y;

    this.dragGrabOffset = { x: offsetX, y: offsetY, z: 0 };
    // Store local grab vector relative to card center (inverted from dragGrabOffset)
    this.grabLocalOffset = { x: -offsetX, y: -offsetY, z: 0 };

    this.dragTarget = {
      x: this.cardNode.x,
      y: this.cardNode.y,
      z: RETRACTABLE_LANYARD_CONFIG.dragLiftZ,
    };
    this.lastDragTarget = { ...this.dragTarget };
    this.wake();
  }

  /**
   * Unrestricted drag target update. No artificial section radius clamps;
   * optional `viewportBounds` applies gentle elastic resistance only at
   * physical screen edges so the card stays reachable.
   */
  updateDragTarget(worldPoint: Vec3, viewportBounds?: ViewportBounds): void {
    if (!this.isDragging) return;

    let tx = worldPoint.x + this.dragGrabOffset.x;
    let ty = worldPoint.y + this.dragGrabOffset.y;

    if (viewportBounds) {
      const pad = RETRACTABLE_LANYARD_CONFIG.edgeResistancePad;
      tx = applySoftEdgeBounds(tx, viewportBounds.minX, viewportBounds.maxX, pad);
      ty = applySoftEdgeBounds(ty, viewportBounds.minY, viewportBounds.maxY, pad);
    }

    // Grab-offset torque: pulling by a lower corner produces stronger rotational swing
    const dvx = tx - this.lastDragTarget.x;
    const dvy = ty - this.lastDragTarget.y;
    const torqueBias = this.grabLocalOffset.y < 0 ? 1.0 + Math.abs(this.grabLocalOffset.y) * 0.48 : 0.72;
    this.angVelZ += clamp((-dvx * 2.2 * torqueBias + dvy * this.grabLocalOffset.x * 0.65), -3.2, 3.2);
    this.angVelX += clamp(dvy * 1.4, -2.0, 2.0);

    this.lastDragTarget.x = tx;
    this.lastDragTarget.y = ty;
    this.dragTarget = { x: tx, y: ty, z: RETRACTABLE_LANYARD_CONFIG.dragLiftZ };
    this.wake();
  }

  endDrag(throwVelX = 0, throwVelY = 0): void {
    if (!this.isDragging) return;
    this.isDragging = false;
    const vx = clamp(
      throwVelX,
      -INTERACTION_CONFIG.maxThrowVelocity,
      INTERACTION_CONFIG.maxThrowVelocity
    );
    const vy = clamp(
      throwVelY,
      -INTERACTION_CONFIG.maxThrowVelocity,
      INTERACTION_CONFIG.maxThrowVelocity
    );
    const dt = this.config.fixedDt;
    this.cardNode.oldX = this.cardNode.x - vx * dt * 0.9;
    this.cardNode.oldY = this.cardNode.y - vy * dt * 0.9;

    // Torque impulse on release proportional to grab point distance from center
    const leverFactor = 1 + Math.min(1.2, Math.hypot(this.grabLocalOffset.x, this.grabLocalOffset.y) * 0.55);
    this.angVelZ += clamp(-vx * 0.32 * leverFactor, -6.5, 6.5);
    this.angVelX += clamp(vy * 0.16, -3.5, 3.5);
    this.wake();
  }

  toggleFlip(): boolean {
    this.isFlipped = !this.isFlipped;
    this.flipTargetAngle = this.isFlipped ? Math.PI : 0;
    this.wake();
    return this.isFlipped;
  }

  nudge(impulseX: number, impulseY = 0): void {
    const dt = this.config.fixedDt;
    this.cardNode.oldX -= clamp(impulseX, -4, 4) * dt;
    this.cardNode.oldY -= clamp(impulseY, -4, 4) * dt;
    this.angVelZ += clamp(-impulseX * 0.25, -2.5, 2.5);
    this.wake();
  }

  reset(withSwing = false): void {
    this.isDragging = false;
    this.isFlipped = false;
    this.flipAngle = 0;
    this.flipTargetAngle = 0;
    this.flipVel = 0;
    this.tiltZ = 0;
    this.tiltX = 0;
    this.angVelZ = 0;
    this.angVelX = 0;
    this.accumulator = 0;
    this.currentSegmentLength = this.config.segmentLength;

    const { anchor, segmentLength, pivotToCenter } = this.config;
    for (let i = 0; i < this.strapNodes.length; i++) {
      const y = anchor.y - i * segmentLength;
      const n = this.strapNodes[i];
      n.x = anchor.x;
      n.y = y;
      n.z = anchor.z;
      n.oldX = anchor.x;
      n.oldY = y;
      n.oldZ = anchor.z;
    }

    const clipY = anchor.y - this.config.strapSegments * segmentLength;
    this.cardNode.x = anchor.x;
    this.cardNode.y = clipY - pivotToCenter;
    this.cardNode.z = anchor.z;
    this.cardNode.oldX = this.cardNode.x;
    this.cardNode.oldY = this.cardNode.y;
    this.cardNode.oldZ = this.cardNode.z;

    if (withSwing) {
      this.applyInitialSwing();
    } else {
      this.sleeping = true;
      this.sleepCounter = this.config.sleepFramesRequired;
    }
  }

  step(frameDt: number): CardPhysicsSnapshot {
    if (!Number.isFinite(frameDt) || frameDt <= 0) {
      return this.getSnapshot();
    }

    if (this.isSleeping()) {
      return this.getSnapshot();
    }

    const clampedDt = Math.min(0.05, frameDt);
    this.accumulator += clampedDt;
    const dt = this.config.fixedDt;
    let substeps = 0;

    while (this.accumulator >= dt && substeps < this.config.maxSubsteps) {
      this.fixedStep(dt);
      this.accumulator -= dt;
      substeps++;
    }

    if (substeps === this.config.maxSubsteps) {
      this.accumulator = 0;
    }

    if (!isFiniteVec(this.cardNode) || this.strapNodes.some((n) => !isFiniteVec(n))) {
      this.reset(false);
    }

    return this.getSnapshot();
  }

  private fixedStep(dt: number): void {
    const {
      anchor,
      gravity,
      linearDamping,
      angularDamping,
      strapSegments,
      segmentLength,
      pivotToCenter,
      constraintIterations,
      maxSpeed,
      maxAngularVelocity,
    } = this.config;
    const dt2 = dt * dt;
    const maxStepDist = maxSpeed * dt;
    const c = this.cardNode;

    // 0. Dynamic retractable lanyard length
    const distFromAnchor = Math.hypot(c.x - anchor.x, c.y - anchor.y, c.z - anchor.z);
    const maxSegLen = segmentLength * RETRACTABLE_LANYARD_CONFIG.maxStretchFactor;
    if (this.isDragging) {
      const neededSegLen = clamp(
        (distFromAnchor - pivotToCenter * 0.85) / Math.max(1, strapSegments),
        segmentLength,
        maxSegLen
      );
      this.currentSegmentLength +=
        (neededSegLen - this.currentSegmentLength) * RETRACTABLE_LANYARD_CONFIG.extendLerp;
    } else if (this.currentSegmentLength > segmentLength + 0.0005) {
      // Retract smoothly back toward rest length like a retractable badge reel
      this.currentSegmentLength +=
        (segmentLength - this.currentSegmentLength) * RETRACTABLE_LANYARD_CONFIG.retractLerp;
      if (this.currentSegmentLength < segmentLength + 0.0005) {
        this.currentSegmentLength = segmentLength;
      }
    } else {
      this.currentSegmentLength = segmentLength;
    }

    const activeSegLen = this.currentSegmentLength;

    // 1. Integrate strap nodes
    for (let i = 1; i < this.strapNodes.length; i++) {
      const n = this.strapNodes[i];
      let vx = (n.x - n.oldX) * linearDamping;
      let vy = (n.y - n.oldY) * linearDamping;
      let vz = (n.z - n.oldZ) * linearDamping;
      const spd = Math.hypot(vx, vy, vz);
      if (spd > maxStepDist) {
        const s = maxStepDist / spd;
        vx *= s;
        vy *= s;
        vz *= s;
      }
      n.oldX = n.x;
      n.oldY = n.y;
      n.oldZ = n.z;
      n.x += vx;
      n.y += vy + gravity * dt2 * 0.65;
      n.z += vz * 0.92;
    }

    // 2. Integrate card rigid body center of mass
    if (this.isDragging) {
      c.oldX = c.x;
      c.oldY = c.y;
      c.oldZ = c.z;
      c.x += (this.dragTarget.x - c.x) * 0.48;
      c.y += (this.dragTarget.y - c.y) * 0.48;
      c.z += (this.dragTarget.z - c.z) * 0.28;
    } else {
      let vx = (c.x - c.oldX) * linearDamping;
      let vy = (c.y - c.oldY) * linearDamping;
      let vz = (c.z - c.oldZ) * linearDamping;
      const spd = Math.hypot(vx, vy, vz);
      if (spd > maxStepDist) {
        const s = maxStepDist / spd;
        vx *= s;
        vy *= s;
        vz *= s;
      }
      c.oldX = c.x;
      c.oldY = c.y;
      c.oldZ = c.z;
      c.x += vx;
      c.y += vy + gravity * dt2;
      // Gently pull Z back toward hanging plane z = 0
      c.z += vz - c.z * 0.09;
    }

    // 3. Solve distance constraints (anchor -> retractable strap -> clip -> card center)
    const lastIdx = this.strapNodes.length - 1;
    for (let iter = 0; iter < constraintIterations; iter++) {
      const a0 = this.strapNodes[0];
      a0.x = anchor.x;
      a0.y = anchor.y;
      a0.z = anchor.z;

      for (let i = 0; i < lastIdx; i++) {
        this.solveDistance(
          this.strapNodes[i],
          this.strapNodes[i + 1],
          activeSegLen,
          i === 0 ? 0 : 0.5,
          0.5
        );
      }

      // Keep metal clip strictly attached to card slot
      const cardInvMass = this.isDragging ? 0.04 : 0.35;
      const clipInvMass = 1 - cardInvMass;
      this.solveDistance(
        this.strapNodes[lastIdx],
        this.cardNode,
        pivotToCenter,
        clipInvMass,
        cardInvMass
      );
    }

    // 4. Compute natural pendulum tilt from strap clip -> card center vector
    const clip = this.strapNodes[lastIdx];
    const rx = c.x - clip.x;
    const ry = c.y - clip.y;
    const rz = c.z - clip.z;
    const targetTiltZ = clamp(Math.atan2(rx, Math.max(0.22, -ry)), -1.05, 1.05);
    const targetTiltX = clamp(-Math.atan2(rz, Math.max(0.22, -ry)) * 0.65, -0.45, 0.45);

    const kTilt = 46;
    this.angVelZ = (this.angVelZ + (targetTiltZ - this.tiltZ) * kTilt * dt) * angularDamping;
    this.angVelX = (this.angVelX + (targetTiltX - this.tiltX) * kTilt * dt) * angularDamping;
    this.angVelZ = clamp(this.angVelZ, -maxAngularVelocity, maxAngularVelocity);
    this.angVelX = clamp(this.angVelX, -maxAngularVelocity, maxAngularVelocity);
    this.tiltZ += this.angVelZ * dt;
    this.tiltX += this.angVelX * dt;

    // 5. Critically damped spring for controlled 180° flip
    const omega = (Math.PI * 2) / (this.config.flipDurationSec * 1.15);
    const flipErr = this.flipTargetAngle - this.flipAngle;
    const springAcc = omega * omega * flipErr - 1.85 * omega * this.flipVel;
    this.flipVel += springAcc * dt;
    this.flipAngle += this.flipVel * dt;

    // 6. Sleep detection for minimal idle CPU/GPU consumption
    const cardMove = Math.hypot(c.x - c.oldX, c.y - c.oldY, c.z - c.oldZ);
    const flipMove =
      Math.abs(this.flipTargetAngle - this.flipAngle) + Math.abs(this.flipVel) * 0.05;
    const angMove = Math.abs(this.angVelZ) + Math.abs(this.angVelX);
    const strapSettled = Math.abs(this.currentSegmentLength - segmentLength) < 0.002;

    if (
      !this.isDragging &&
      strapSettled &&
      cardMove < this.config.sleepLinearThreshold &&
      angMove < this.config.sleepAngularThreshold &&
      flipMove < 0.008
    ) {
      this.sleepCounter++;
      if (this.sleepCounter >= this.config.sleepFramesRequired) {
        this.sleeping = true;
        this.flipAngle = this.flipTargetAngle;
        this.flipVel = 0;
        this.angVelZ = 0;
        this.angVelX = 0;
        this.currentSegmentLength = segmentLength;
      }
    } else {
      this.sleepCounter = 0;
    }
  }

  private solveDistance(
    a: VerletNode,
    b: VerletNode,
    targetDist: number,
    invMassA: number,
    invMassB: number
  ): void {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dz = b.z - a.z;
    const dist = Math.hypot(dx, dy, dz);
    if (dist < 0.00001) return;
    const diff = (dist - targetDist) / dist;
    const sum = invMassA + invMassB;
    if (sum <= 0) return;

    const corrX = dx * diff;
    const corrY = dy * diff;
    const corrZ = dz * diff;

    if (!a.pinned && invMassA > 0) {
      const wA = invMassA / sum;
      a.x += corrX * wA;
      a.y += corrY * wA;
      a.z += corrZ * wA;
    }
    if (!b.pinned && invMassB > 0) {
      const wB = invMassB / sum;
      b.x -= corrX * wB;
      b.y -= corrY * wB;
      b.z -= corrZ * wB;
    }
  }

  getSnapshot(): CardPhysicsSnapshot {
    const last = this.strapNodes[this.strapNodes.length - 1];
    return {
      cardPos: { x: this.cardNode.x, y: this.cardNode.y, z: this.cardNode.z },
      clipPos: { x: last.x, y: last.y, z: last.z },
      tiltZ: this.tiltZ,
      tiltX: this.tiltX,
      flipAngle: this.flipAngle,
      isFlipped: this.isFlipped,
      isSleeping: this.isSleeping(),
      strapPoints: this.strapNodes,
      strapStretchRatio: this.currentSegmentLength / Math.max(0.01, this.config.segmentLength),
      isDragging: this.isDragging,
    };
  }
}
