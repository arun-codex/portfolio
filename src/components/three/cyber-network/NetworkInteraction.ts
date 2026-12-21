import * as THREE from "three";
import { LAYER_PARALLAX } from "./constants";
import type { NetworkNode, ScreenExclusionZone } from "./types";

export class NetworkInteractionController {
  readonly cursorLines: THREE.LineSegments;
  targetPointerX = 0;
  targetPointerY = 0;
  currentPointerX = 0;
  currentPointerY = 0;
  pointerScreenX = -9999;
  pointerScreenY = -9999;
  pointerInside = false;
  scrollY = 0;

  private readonly maxTempLinks: number;
  private readonly positions: Float32Array;
  private readonly colors: Float32Array;
  private readonly posAttr: THREE.BufferAttribute;
  private readonly colAttr: THREE.BufferAttribute;
  private readonly geometry: THREE.BufferGeometry;
  private readonly material: THREE.LineBasicMaterial;
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNdc = new THREE.Vector2();
  private readonly planeZ0 = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  private readonly hitPoint = new THREE.Vector3();

  constructor(maxTempLinks: number) {
    this.maxTempLinks = Math.max(0, maxTempLinks);
    const verts = Math.max(2, this.maxTempLinks * 2);
    this.positions = new Float32Array(verts * 3);
    this.colors = new Float32Array(verts * 3);
    this.geometry = new THREE.BufferGeometry();
    this.posAttr = new THREE.BufferAttribute(this.positions, 3);
    this.colAttr = new THREE.BufferAttribute(this.colors, 3);
    this.geometry.setAttribute("position", this.posAttr);
    this.geometry.setAttribute("color", this.colAttr);

    this.material = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.cursorLines = new THREE.LineSegments(this.geometry, this.material);
    this.cursorLines.frustumCulled = false;
  }

  setPointer(screenX: number, screenY: number, viewportW: number, viewportH: number): void {
    this.pointerInside = true;
    this.pointerScreenX = screenX;
    this.pointerScreenY = screenY;
    this.targetPointerX = (screenX / Math.max(1, viewportW)) * 2 - 1;
    this.targetPointerY = (screenY / Math.max(1, viewportH)) * 2 - 1;
  }

  clearPointer(): void {
    this.pointerInside = false;
    this.pointerScreenX = -9999;
    this.pointerScreenY = -9999;
    this.targetPointerX = 0;
    this.targetPointerY = 0;
  }

  update(
    dt: number,
    nodes: NetworkNode[],
    camera: THREE.PerspectiveCamera,
    viewportW: number,
    viewportH: number,
    cursorRadiusPx: number,
    enableParallax: boolean,
    getNodeScreenPos: (index: number) => { x: number; y: number }
  ): void {
    const damp = 1 - Math.exp(-dt * 4.2);
    const tx = enableParallax ? this.targetPointerX : 0;
    const ty = enableParallax ? this.targetPointerY : 0;
    this.currentPointerX += (tx - this.currentPointerX) * damp;
    this.currentPointerY += (ty - this.currentPointerY) * damp;

    if (!this.pointerInside || !enableParallax || this.maxTempLinks <= 0 || cursorRadiusPx <= 0) {
      this.geometry.setDrawRange(0, 0);
      return;
    }

    // Ray-plane intersection onto z = 0 for accurate cursor world position
    this.pointerNdc.set(
      (this.pointerScreenX / Math.max(1, viewportW)) * 2 - 1,
      -(this.pointerScreenY / Math.max(1, viewportH)) * 2 + 1
    );
    this.raycaster.setFromCamera(this.pointerNdc, camera);
    const hasHit = this.raycaster.ray.intersectPlane(this.planeZ0, this.hitPoint);
    if (!hasHit) {
      this.geometry.setDrawRange(0, 0);
      return;
    }

    const candidates: Array<{ idx: number; distPx: number }> = [];
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      if (n.layer === "distant") continue;
      const sp = getNodeScreenPos(i);
      const dx = sp.x - this.pointerScreenX;
      const dy = sp.y - this.pointerScreenY;
      const distPx = Math.sqrt(dx * dx + dy * dy);
      if (distPx <= cursorRadiusPx) {
        const falloff = 1 - distPx / cursorRadiusPx;
        n.activity = Math.max(n.activity, falloff * 0.72);
        // Gentle attraction toward cursor (never permanent displacement)
        const pull = falloff * 0.16;
        n.offsetX += (this.hitPoint.x - n.baseX) * pull * dt * 3.0;
        n.offsetY += (this.hitPoint.y - n.baseY) * pull * dt * 3.0;
        candidates.push({ idx: i, distPx });
      }
    }

    candidates.sort((a, b) => a.distPx - b.distPx);
    const linkCount = Math.min(this.maxTempLinks, candidates.length);

    for (let i = 0; i < linkCount; i++) {
      const { idx, distPx } = candidates[i];
      const n = nodes[idx];
      const pConf = LAYER_PARALLAX[n.layer];
      const nx = n.x + this.currentPointerX * pConf.pointer;
      const ny = n.y - this.currentPointerY * pConf.pointer + this.scrollY * pConf.scroll;
      const alpha = (1 - distPx / cursorRadiusPx) * 0.28;

      const base = i * 6;
      this.positions[base] = this.hitPoint.x;
      this.positions[base + 1] = this.hitPoint.y;
      this.positions[base + 2] = 0;
      this.positions[base + 3] = nx;
      this.positions[base + 4] = ny;
      this.positions[base + 5] = n.z;

      this.colors[base] = 0.133 * alpha;
      this.colors[base + 1] = 0.827 * alpha;
      this.colors[base + 2] = 0.933 * alpha;
      this.colors[base + 3] = 0.545 * alpha * 0.6;
      this.colors[base + 4] = 0.361 * alpha * 0.6;
      this.colors[base + 5] = 0.965 * alpha * 0.6;
    }

    this.geometry.setDrawRange(0, linkCount * 2);
    this.posAttr.needsUpdate = true;
    this.colAttr.needsUpdate = true;
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}

export function findNearestVisibleNode(
  nodes: readonly NetworkNode[],
  screenX: number,
  screenY: number,
  getNodeScreenPos: (index: number) => { x: number; y: number }
): number {
  let bestIdx = 0;
  let bestDist2 = Infinity;
  for (let i = 0; i < nodes.length; i++) {
    if (nodes[i].layer === "distant") continue;
    const sp = getNodeScreenPos(i);
    const dx = sp.x - screenX;
    const dy = sp.y - screenY;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestDist2) {
      bestDist2 = d2;
      bestIdx = i;
    }
  }
  return bestIdx;
}

export function computeCachedExclusionZones(): ScreenExclusionZone[] {
  if (typeof document === "undefined") return [];
  const zones: ScreenExclusionZone[] = [];

  const heroCopy = document.querySelector(".portfolio-hero-copy");
  if (heroCopy) {
    const r = heroCopy.getBoundingClientRect();
    if (r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight) {
      zones.push({
        centerX: r.left + r.width / 2,
        centerY: r.top + r.height / 2,
        radiusX: r.width * 0.68,
        radiusY: r.height * 0.66,
        attenuation: 0.2,
      });
    }
  }

  const portrait = document.querySelector(".portfolio-hero-portrait");
  if (portrait) {
    const r = portrait.getBoundingClientRect();
    if (r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight) {
      zones.push({
        centerX: r.left + r.width / 2,
        centerY: r.top + r.height / 2,
        radiusX: r.width * 0.72,
        radiusY: r.height * 0.72,
        attenuation: 0.14,
      });
    }
  }

  return zones;
}
