import * as THREE from "three";
import { LAYER_PARALLAX, NETWORK_TOPOLOGY } from "./constants";
import { computeExclusionMultiplier } from "./NetworkNodes";
import { SpatialGrid } from "./SpatialGrid";
import type { NetworkConnection, NetworkNode, ScreenExclusionZone } from "./types";

function makePairKey(a: number, b: number): number {
  return a < b ? a * 4096 + b : b * 4096 + a;
}

export class NetworkConnectionsManager {
  readonly lineSegments: THREE.LineSegments;
  readonly connections: NetworkConnection[] = [];
  readonly adjacency: Map<number, number[]> = new Map();

  private readonly grid: SpatialGrid;
  private readonly maxEdges: number;
  private readonly edgeMap = new Map<number, NetworkConnection>();
  private readonly neighborCounts: Int16Array;
  private readonly queryScratch: number[] = [];
  private readonly positions: Float32Array;
  private readonly colors: Float32Array;
  private readonly posAttr: THREE.BufferAttribute;
  private readonly colAttr: THREE.BufferAttribute;
  private readonly geometry: THREE.BufferGeometry;
  private readonly material: THREE.LineBasicMaterial;
  private topologyTimer: number = NETWORK_TOPOLOGY.updateIntervalSec;

  constructor(maxNodes: number, maxConnectionsPerNode: number, cellSize: number) {
    this.maxEdges = Math.max(16, maxNodes * maxConnectionsPerNode * 2);
    this.grid = new SpatialGrid(cellSize);
    this.neighborCounts = new Int16Array(maxNodes);

    this.positions = new Float32Array(this.maxEdges * 2 * 3);
    this.colors = new Float32Array(this.maxEdges * 2 * 3);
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

    this.lineSegments = new THREE.LineSegments(this.geometry, this.material);
    this.lineSegments.frustumCulled = false;
  }

  recomputeTopology(nodes: NetworkNode[], maxNeighborsPerNode: number): void {
    this.grid.clear();
    this.neighborCounts.fill(0);

    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      if (n.layer === "distant") continue; // Keep distant background uncluttered
      this.grid.insert(i, n.x, n.y, n.z);
    }

    // Mark all existing edges as fading out (target 0) before refreshing active ones
    for (const edge of this.edgeMap.values()) {
      edge.targetOpacity = 0;
    }

    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      if (a.layer === "distant") continue;
      if (this.neighborCounts[i] >= maxNeighborsPerNode) continue;

      const nearby = this.grid.queryNearby(a.x, a.y, a.z, this.queryScratch);
      const maxDist = a.connectionRadius;

      // Sort candidate neighbors by squared distance to prefer nearest links
      const candidates: Array<{ idx: number; dist: number }> = [];
      for (let k = 0; k < nearby.length; k++) {
        const j = nearby[k];
        if (j <= i) continue;
        const b = nodes[j];
        if (b.layer === "distant") continue;
        if (this.neighborCounts[j] >= maxNeighborsPerNode) continue;

        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dz = (a.z - b.z) * 1.15;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        const key = makePairKey(i, j);
        const existing = this.edgeMap.get(key);
        const threshold = existing ? maxDist * NETWORK_TOPOLOGY.disconnectHysteresis : maxDist;
        if (dist <= threshold) {
          candidates.push({ idx: j, dist });
        }
      }

      candidates.sort((u, v) => u.dist - v.dist);

      for (let c = 0; c < candidates.length; c++) {
        if (this.neighborCounts[i] >= maxNeighborsPerNode) break;
        const { idx: j, dist } = candidates[c];
        if (this.neighborCounts[j] >= maxNeighborsPerNode) continue;

        const key = makePairKey(i, j);
        let edge = this.edgeMap.get(key);
        const distFactor = Math.max(0, 1 - dist / (maxDist * NETWORK_TOPOLOGY.disconnectHysteresis));
        const targetOp = 0.045 + distFactor * 0.085;

        if (!edge && this.connections.length < this.maxEdges) {
          edge = { a: i, b: j, opacity: 0, targetOpacity: targetOp, distance: dist, highlight: 0 };
          this.edgeMap.set(key, edge);
          this.connections.push(edge);
        } else if (edge) {
          edge.distance = dist;
          edge.targetOpacity = targetOp;
        }
        this.neighborCounts[i]++;
        this.neighborCounts[j]++;
      }
    }

    // Rebuild lightweight adjacency map for packets and BFS ripples
    this.adjacency.clear();
    for (let i = 0; i < this.connections.length; i++) {
      const e = this.connections[i];
      if (e.targetOpacity <= 0 && e.opacity <= 0.005) continue;
      let listA = this.adjacency.get(e.a);
      if (!listA) {
        listA = [];
        this.adjacency.set(e.a, listA);
      }
      listA.push(e.b);

      let listB = this.adjacency.get(e.b);
      if (!listB) {
        listB = [];
        this.adjacency.set(e.b, listB);
      }
      listB.push(e.a);
    }
  }

  update(
    dt: number,
    nodes: NetworkNode[],
    maxNeighborsPerNode: number,
    scrollY: number,
    pointerX: number,
    pointerY: number,
    zones: readonly ScreenExclusionZone[],
    getNodeScreenPos: (index: number) => { x: number; y: number },
    hoverSyncBoost: number
  ): void {
    this.topologyTimer += dt;
    if (this.topologyTimer >= NETWORK_TOPOLOGY.updateIntervalSec) {
      this.topologyTimer = 0;
      this.recomputeTopology(nodes, maxNeighborsPerNode);
    }

    const fadeStep = 1 - Math.exp(-dt * NETWORK_TOPOLOGY.edgeFadeSpeed);
    let writeIdx = 0;

    for (let i = this.connections.length - 1; i >= 0; i--) {
      const e = this.connections[i];
      e.opacity += (e.targetOpacity - e.opacity) * fadeStep;
      e.highlight *= Math.exp(-dt * 2.4);

      if (e.targetOpacity <= 0 && e.opacity < 0.004) {
        this.edgeMap.delete(makePairKey(e.a, e.b));
        this.connections.splice(i, 1);
        continue;
      }

      if (writeIdx >= this.maxEdges) continue;

      const na = nodes[e.a];
      const nb = nodes[e.b];
      if (!na || !nb) continue;

      const pa = LAYER_PARALLAX[na.layer];
      const pb = LAYER_PARALLAX[nb.layer];

      const ax = na.x + pointerX * pa.pointer;
      const ay = na.y - pointerY * pa.pointer + scrollY * pa.scroll;
      const bx = nb.x + pointerX * pb.pointer;
      const by = nb.y - pointerY * pb.pointer + scrollY * pb.scroll;

      const sA = getNodeScreenPos(e.a);
      const sB = getNodeScreenPos(e.b);
      const mask = Math.min(
        computeExclusionMultiplier(sA.x, sA.y, zones),
        computeExclusionMultiplier(sB.x, sB.y, zones)
      );

      const activityBoost = Math.min(
        0.28,
        (na.activity + nb.activity) * 0.14 + e.highlight * 0.22 + hoverSyncBoost * 0.08
      );
      const alpha = Math.min(0.42, (e.opacity + activityBoost) * mask);

      const base = writeIdx * 6;
      this.positions[base] = ax;
      this.positions[base + 1] = ay;
      this.positions[base + 2] = na.z;
      this.positions[base + 3] = bx;
      this.positions[base + 4] = by;
      this.positions[base + 5] = nb.z;

      // Blend indigo/purple idle edges toward cyan when active
      const cyanMix = Math.min(1, activityBoost * 3.2);
      const cr = (0.388 * (1 - cyanMix) + 0.133 * cyanMix) * alpha;
      const cg = (0.4 * (1 - cyanMix) + 0.827 * cyanMix) * alpha;
      const cb = (0.945 * (1 - cyanMix) + 0.933 * cyanMix) * alpha;

      this.colors[base] = cr;
      this.colors[base + 1] = cg;
      this.colors[base + 2] = cb;
      this.colors[base + 3] = cr;
      this.colors[base + 4] = cg;
      this.colors[base + 5] = cb;

      writeIdx++;
    }

    this.geometry.setDrawRange(0, writeIdx * 2);
    this.posAttr.needsUpdate = true;
    this.colAttr.needsUpdate = true;
  }

  getActiveEdgeCount(): number {
    return this.connections.length;
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
