import * as THREE from "three";
import { createSeededRandom, LAYER_PARALLAX, PACKET_COLORS } from "./constants";
import type { NetworkConnection, NetworkNode, NetworkPacket } from "./types";

const TRAIL_SEGMENTS = 4;

export class NetworkPacketsManager {
  readonly trailLines: THREE.LineSegments;
  readonly packets: NetworkPacket[] = [];

  private readonly maxPackets: number;
  private readonly rand = createSeededRandom(4207);
  private readonly positions: Float32Array;
  private readonly colors: Float32Array;
  private readonly posAttr: THREE.BufferAttribute;
  private readonly colAttr: THREE.BufferAttribute;
  private readonly geometry: THREE.BufferGeometry;
  private readonly material: THREE.LineBasicMaterial;

  constructor(maxPackets: number) {
    this.maxPackets = Math.max(0, maxPackets);
    for (let i = 0; i < this.maxPackets; i++) {
      const [colorR, colorG, colorB] = PACKET_COLORS[i % PACKET_COLORS.length];
      this.packets.push({
        active: false,
        sourceIdx: 0,
        targetIdx: 0,
        progress: 0,
        speed: 0.45 + this.rand() * 0.55,
        colorR,
        colorG,
        colorB,
        hopsRemaining: 0,
        fade: 0,
      });
    }

    const totalVertices = Math.max(1, this.maxPackets * TRAIL_SEGMENTS * 2);
    this.positions = new Float32Array(totalVertices * 3);
    this.colors = new Float32Array(totalVertices * 3);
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

    this.trailLines = new THREE.LineSegments(this.geometry, this.material);
    this.trailLines.frustumCulled = false;
  }

  private spawnPacket(
    packet: NetworkPacket,
    connections: readonly NetworkConnection[]
  ): void {
    if (connections.length === 0) return;
    const edge = connections[Math.floor(this.rand() * connections.length)];
    if (!edge || edge.opacity < 0.015) return;
    const forward = this.rand() >= 0.5;
    packet.active = true;
    packet.sourceIdx = forward ? edge.a : edge.b;
    packet.targetIdx = forward ? edge.b : edge.a;
    packet.progress = 0;
    packet.speed = 0.42 + this.rand() * 0.58;
    packet.hopsRemaining = 1 + Math.floor(this.rand() * 2);
    packet.fade = 1;
  }

  spawnDirectedBurst(
    originIdx: number,
    adjacency: Map<number, number[]>,
    count: number
  ): void {
    const neighbors = adjacency.get(originIdx);
    if (!neighbors || neighbors.length === 0) return;
    let spawned = 0;
    for (let i = 0; i < this.packets.length && spawned < count; i++) {
      const p = this.packets[i];
      if (!p.active) {
        p.active = true;
        p.sourceIdx = originIdx;
        p.targetIdx = neighbors[spawned % neighbors.length];
        p.progress = 0;
        p.speed = 0.85 + this.rand() * 0.4;
        p.hopsRemaining = 2;
        p.fade = 1;
        spawned++;
      }
    }
  }

  update(
    dt: number,
    nodes: NetworkNode[],
    connections: readonly NetworkConnection[],
    adjacency: Map<number, number[]>,
    scrollY: number,
    pointerX: number,
    pointerY: number,
    activityMult: number
  ): number {
    let writeIdx = 0;
    let activeCount = 0;

    for (let i = 0; i < this.packets.length; i++) {
      const p = this.packets[i];
      if (!p.active) {
        if (this.rand() < dt * 1.4 * activityMult) {
          this.spawnPacket(p, connections);
        }
        continue;
      }

      const src = nodes[p.sourceIdx];
      const dst = nodes[p.targetIdx];
      if (!src || !dst) {
        p.active = false;
        continue;
      }

      p.progress += p.speed * activityMult * dt;
      if (p.progress >= 1) {
        // Briefly illuminate arrival node
        dst.activity = Math.min(1.4, dst.activity + 0.55);

        const nextNeighbors = adjacency.get(p.targetIdx);
        if (p.hopsRemaining > 0 && nextNeighbors && nextNeighbors.length > 0) {
          const filtered = nextNeighbors.filter((id) => id !== p.sourceIdx);
          const pickPool = filtered.length > 0 ? filtered : nextNeighbors;
          p.sourceIdx = p.targetIdx;
          p.targetIdx = pickPool[Math.floor(this.rand() * pickPool.length)];
          p.progress = 0;
          p.hopsRemaining -= 1;
        } else {
          p.active = false;
          continue;
        }
      }

      activeCount++;
      const sP = LAYER_PARALLAX[src.layer];
      const dP = LAYER_PARALLAX[dst.layer];
      const sx = src.x + pointerX * sP.pointer;
      const sy = src.y - pointerY * sP.pointer + scrollY * sP.scroll;
      const dx = dst.x + pointerX * dP.pointer;
      const dy = dst.y - pointerY * dP.pointer + scrollY * dP.scroll;

      const tailLen = 0.22;
      for (let t = 0; t < TRAIL_SEGMENTS; t++) {
        const t1 = Math.max(0, p.progress - (t / TRAIL_SEGMENTS) * tailLen);
        const t0 = Math.max(0, p.progress - ((t + 1) / TRAIL_SEGMENTS) * tailLen);
        if (t1 <= t0) continue;

        const intensity = (1 - t / TRAIL_SEGMENTS) * 0.72 * p.fade * Math.min(1.3, activityMult);
        const base = writeIdx * 6;
        this.positions[base] = sx + (dx - sx) * t0;
        this.positions[base + 1] = sy + (dy - sy) * t0;
        this.positions[base + 2] = src.z + (dst.z - src.z) * t0;
        this.positions[base + 3] = sx + (dx - sx) * t1;
        this.positions[base + 4] = sy + (dy - sy) * t1;
        this.positions[base + 5] = src.z + (dst.z - src.z) * t1;

        this.colors[base] = p.colorR * intensity * 0.25;
        this.colors[base + 1] = p.colorG * intensity * 0.25;
        this.colors[base + 2] = p.colorB * intensity * 0.25;
        this.colors[base + 3] = p.colorR * intensity;
        this.colors[base + 4] = p.colorG * intensity;
        this.colors[base + 5] = p.colorB * intensity;
        writeIdx++;
      }
    }

    this.geometry.setDrawRange(0, writeIdx * 2);
    this.posAttr.needsUpdate = true;
    this.colAttr.needsUpdate = true;
    return activeCount;
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
