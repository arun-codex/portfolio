import * as THREE from "three";
import { CARD_COLORS, CARD_DIMENSIONS } from "./constants";
import type { Vec3 } from "./types";

function createLanyardTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    // Matte black woven fabric base
    ctx.fillStyle = "#10141C";
    ctx.fillRect(0, 0, 512, 128);

    // Subtle woven diagonal grain
    ctx.fillStyle = "rgba(255, 255, 255, 0.028)";
    for (let x = 0; x < 512; x += 6) {
      for (let y = 0; y < 128; y += 6) {
        if (((x + y) / 6) % 2 === 0) {
          ctx.fillRect(x, y, 3, 2);
        }
      }
    }

    // Thin edge stitching (subtle violet & muted cyan)
    ctx.strokeStyle = "rgba(139, 92, 246, 0.55)";
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.lineTo(512, 12);
    ctx.stroke();

    ctx.strokeStyle = "rgba(34, 211, 238, 0.42)";
    ctx.beginPath();
    ctx.moveTo(0, 116);
    ctx.lineTo(512, 116);
    ctx.stroke();
    ctx.setLineDash([]);

    // Repeating original ArunX branding text rotated along strap length
    ctx.fillStyle = "rgba(226, 232, 240, 0.68)";
    ctx.font = "600 22px 'JetBrains Mono', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("ARUNX  •  CYBERSECURITY  •  ARUNX", 256, 65);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(1.6, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface LanyardRibbonHandle {
  mesh: THREE.Mesh;
  update: (points: readonly Vec3[], flipAngle: number) => void;
  dispose: () => void;
}

/**
 * Dynamic woven fabric ribbon mesh updated in-place from Verlet physics nodes.
 * Uses smooth tangent/normal frames with gentle twist propagation from card flips
 * so the strap maintains consistent width with zero UV flipping or allocations.
 */
export function createLanyardRibbon(segmentCount: number): LanyardRibbonHandle {
  const numPts = segmentCount + 1;
  const positions = new Float32Array(numPts * 2 * 3);
  const normals = new Float32Array(numPts * 2 * 3);
  const uvs = new Float32Array(numPts * 2 * 2);
  const indices: number[] = [];

  for (let i = 0; i < numPts; i++) {
    const v = i / segmentCount;
    uvs[i * 4] = v;
    uvs[i * 4 + 1] = 0;
    uvs[i * 4 + 2] = v;
    uvs[i * 4 + 3] = 1;

    if (i < segmentCount) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(positions, 3);
  const normAttr = new THREE.BufferAttribute(normals, 3);
  geometry.setAttribute("position", posAttr);
  geometry.setAttribute("normal", normAttr);
  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);

  const texture = createLanyardTexture();
  const material = new THREE.MeshStandardMaterial({
    map: texture,
    color: CARD_COLORS.metallicSilver,
    roughness: 0.88,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "id-card-fabric-lanyard";
  mesh.frustumCulled = false;

  const halfW = CARD_DIMENSIONS.lanyardWidth / 2;

  const update = (points: readonly Vec3[], flipAngle: number) => {
    const count = Math.min(points.length, numPts);
    let totalLength = 0;

    for (let i = 0; i < count; i++) {
      const p = points[i];
      if (i > 0) {
        const pPrev = points[i - 1];
        totalLength += Math.hypot(p.x - pPrev.x, p.y - pPrev.y, p.z - pPrev.z);
      }
      const prev = points[Math.max(0, i - 1)];
      const next = points[Math.min(count - 1, i + 1)];

      // Smooth tangent along ribbon length
      let tx = next.x - prev.x;
      let ty = next.y - prev.y;
      let tz = next.z - prev.z;
      const tLen = Math.hypot(tx, ty, tz) || 1;
      tx /= tLen;
      ty /= tLen;
      tz /= tLen;

      // Subtle twist tapering smoothly from anchor (0) to clip (partial flipAngle)
      const frac = i / Math.max(1, count - 1);
      const twist = flipAngle * frac * frac * 0.52;
      const cosT = Math.cos(twist);
      const sinT = Math.sin(twist);

      // Base side vector perpendicular to camera-facing strap plane
      const rx = cosT;
      const ry = 0;
      const rz = sinT;

      // Orthonormalize side vector against tangent
      const dot = rx * tx + ry * ty + rz * tz;
      let sx = rx - tx * dot;
      let sy = ry - ty * dot;
      let sz = rz - tz * dot;
      const sLen = Math.hypot(sx, sy, sz) || 1;
      sx /= sLen;
      sy /= sLen;
      sz /= sLen;

      // Face normal = cross(side, tangent)
      const nx = sy * tz - sz * ty;
      const ny = sz * tx - sx * tz;
      const nz = sx * ty - sy * tx;

      // Slight ribbon narrowing under high extension feels physically authentic
      const stretchFactor = Math.max(0.76, Math.min(1, 2.55 / Math.max(2.35, totalLength || 2.35)));
      const hw = halfW * (0.94 + 0.06 * stretchFactor);

      const idx6 = i * 6;
      positions[idx6] = p.x - sx * hw;
      positions[idx6 + 1] = p.y - sy * hw;
      positions[idx6 + 2] = p.z - sz * hw;

      positions[idx6 + 3] = p.x + sx * hw;
      positions[idx6 + 4] = p.y + sy * hw;
      positions[idx6 + 5] = p.z + sz * hw;

      normals[idx6] = nx;
      normals[idx6 + 1] = ny;
      normals[idx6 + 2] = nz;
      normals[idx6 + 3] = nx;
      normals[idx6 + 4] = ny;
      normals[idx6 + 5] = nz;
    }

    // Keep woven ARUNX text crisp & un-stretched during viewport-wide extension
    if (totalLength > 0.1) {
      texture.repeat.x = Math.max(1.2, Math.min(12, totalLength * 0.68));
    }

    posAttr.needsUpdate = true;
    normAttr.needsUpdate = true;
  };

  return {
    mesh,
    update,
    dispose: () => {
      geometry.dispose();
      texture.dispose();
      material.dispose();
    },
  };
}
