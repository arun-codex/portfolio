import * as THREE from "three";
import { PACKET_PALETTE } from "./constants";
import type { OrbitalRingHandle } from "./OrbitalRing";
import type { PacketConfig } from "./types";

interface PacketRuntime {
  config: PacketConfig;
  ring: OrbitalRingHandle;
  radius: number;
  head: THREE.Mesh;
  headMat: THREE.MeshBasicMaterial;
  trails: THREE.Mesh[];
  trailMats: THREE.MeshBasicMaterial[];
}

export interface DataPacketsHandle {
  update: (dt: number, speedMult: number, brightnessMult: number, visibility: number) => void;
  dispose: () => void;
}

const DEFAULT_PACKET_SEEDS: ReadonlyArray<{
  ringIdx: number;
  angle: number;
  speed: number;
  size: number;
}> = [
  { ringIdx: 0, angle: 0.4, speed: 0.78, size: 0.025 },
  { ringIdx: 1, angle: 1.6, speed: -0.58, size: 0.03 },
  { ringIdx: 2, angle: 2.9, speed: 0.38, size: 0.032 },
  { ringIdx: 1, angle: 4.5, speed: -0.72, size: 0.026 },
  { ringIdx: 0, angle: 3.4, speed: 0.62, size: 0.023 },
  { ringIdx: 2, angle: 5.2, speed: 0.46, size: 0.028 },
  { ringIdx: 1, angle: 0.2, speed: -0.48, size: 0.027 },
];

export function createDataPackets(
  rings: OrbitalRingHandle[],
  packetCount: number
): DataPacketsHandle {
  const count = Math.min(Math.max(1, packetCount), DEFAULT_PACKET_SEEDS.length);
  const headGeo = new THREE.SphereGeometry(1, 10, 10);
  const trailGeo = new THREE.SphereGeometry(1, 8, 8);
  const runtimes: PacketRuntime[] = [];
  const materials: THREE.Material[] = [];

  for (let i = 0; i < count; i++) {
    const seed = DEFAULT_PACKET_SEEDS[i];
    const ring = rings[seed.ringIdx % rings.length];
    const radius = ring.radius;
    const color = PACKET_PALETTE[i % PACKET_PALETTE.length];
    const trailSegments = 4;

    const headMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    materials.push(headMat);

    const head = new THREE.Mesh(headGeo, headMat);
    head.scale.setScalar(seed.size);
    ring.spinGroup.add(head);

    const trails: THREE.Mesh[] = [];
    const trailMats: THREE.MeshBasicMaterial[] = [];
    for (let t = 0; t < trailSegments; t++) {
      const tMat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.48 * (1 - t / trailSegments),
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      materials.push(tMat);
      const tMesh = new THREE.Mesh(trailGeo, tMat);
      tMesh.scale.setScalar(seed.size * (0.78 - t * 0.14));
      ring.spinGroup.add(tMesh);
      trails.push(tMesh);
      trailMats.push(tMat);
    }

    runtimes.push({
      config: {
        ringId: ring.config.id,
        angle: seed.angle,
        speed: seed.speed,
        color,
        size: seed.size,
        trailSegments,
      },
      ring,
      radius,
      head,
      headMat,
      trails,
      trailMats,
    });
  }

  const update = (dt: number, speedMult: number, brightnessMult: number, visibility: number) => {
    const v = Math.min(1, Math.max(0, visibility));
    for (let i = 0; i < runtimes.length; i++) {
      const p = runtimes[i];
      p.config.angle += p.config.speed * speedMult * dt;
      const a = p.config.angle;
      const x = Math.cos(a) * p.radius;
      const y = Math.sin(a) * p.radius;
      p.head.position.set(x, y, 0);

      // Subtle boost when passing near a connection node on the same ring
      let nodeProximity = 0;
      const nodes = p.ring.nodes;
      for (let n = 0; n < nodes.length; n++) {
        let diff = Math.abs((a - nodes[n].angle) % (Math.PI * 2));
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        if (diff < 0.24) {
          const prox = 1 - diff / 0.24;
          if (prox > nodeProximity) nodeProximity = prox;
        }
      }

      const boost = 1 + nodeProximity * 0.5;
      p.head.scale.setScalar(p.config.size * (1 + nodeProximity * 0.45));
      p.headMat.opacity = Math.min(1, 0.9 * brightnessMult * v * boost);

      const dir = p.config.speed >= 0 ? -1 : 1;
      for (let t = 0; t < p.trails.length; t++) {
        const lag = (t + 1) * 0.068 * dir * Math.min(1.8, 0.8 + speedMult * 0.3);
        const ta = a + lag;
        p.trails[t].position.set(Math.cos(ta) * p.radius, Math.sin(ta) * p.radius, 0);
        const fade = 1 - t / p.trails.length;
        p.trailMats[t].opacity = Math.min(0.85, 0.46 * fade * brightnessMult * v * boost);
      }
    }
  };

  return {
    update,
    dispose: () => {
      headGeo.dispose();
      trailGeo.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
