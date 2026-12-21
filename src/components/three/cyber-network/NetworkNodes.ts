import * as THREE from "three";
import { createSeededRandom, LAYER_PARALLAX, LAYER_RATIOS } from "./constants";
import type { NetworkLayer, NetworkNode, ScreenExclusionZone } from "./types";

const NODE_COLORS: Record<NetworkLayer, ReadonlyArray<[number, number, number]>> = {
  distant: [
    [0.58, 0.639, 0.722], // #94A3B8 slate
    [0.388, 0.4, 0.945], // #6366F1 indigo
  ],
  primary: [
    [0.545, 0.361, 0.965], // #8B5CF6 purple
    [0.388, 0.4, 0.945], // #6366F1 indigo
    [0.133, 0.827, 0.933], // #22D3EE cyan
    [0.655, 0.545, 0.98], // #A78BFA violet
  ],
  foreground: [
    [0.655, 0.545, 0.98], // #A78BFA violet
    [0.133, 0.827, 0.933], // #22D3EE cyan
    [0.58, 0.639, 0.722], // #94A3B8 slate
  ],
};

export function createNodeCollection(
  count: number,
  halfW: number,
  halfH: number,
  baseConnectionRadius: number,
  seed = 1337
): NetworkNode[] {
  const rand = createSeededRandom(seed);
  const nodes: NetworkNode[] = [];

  const distantCutoff = Math.round(count * LAYER_RATIOS.distant);
  const primaryCutoff = distantCutoff + Math.round(count * LAYER_RATIOS.primary);

  for (let i = 0; i < count; i++) {
    let layer: NetworkLayer = "primary";
    if (i < distantCutoff) layer = "distant";
    else if (i >= primaryCutoff) layer = "foreground";

    const palette = NODE_COLORS[layer];
    const [colorR, colorG, colorB] = palette[Math.floor(rand() * palette.length)];

    let z: number;
    let size: number;
    let baseOpacity: number;
    let speedScale: number;
    let radiusMult: number;

    if (layer === "distant") {
      z = -6.2 + rand() * 3.2; // [-6.2, -3.0]
      size = 2.0 + rand() * 1.4;
      baseOpacity = 0.12 + rand() * 0.13; // 0.12..0.25
      speedScale = 0.08 + rand() * 0.06;
      radiusMult = 1.05;
    } else if (layer === "primary") {
      z = -2.4 + rand() * 3.4; // [-2.4, +1.0]
      size = 2.8 + rand() * 1.9;
      baseOpacity = 0.24 + rand() * 0.2; // 0.24..0.44
      speedScale = 0.14 + rand() * 0.11;
      radiusMult = 1.0;
    } else {
      z = 1.2 + rand() * 2.2; // [+1.2, +3.4]
      size = 3.8 + rand() * 2.2;
      baseOpacity = 0.36 + rand() * 0.22; // 0.36..0.58
      speedScale = 0.18 + rand() * 0.12;
      radiusMult = 1.15;
    }

    const spreadW = halfW * (layer === "distant" ? 1.45 : layer === "primary" ? 1.18 : 1.05);
    const spreadH = halfH * (layer === "distant" ? 1.45 : layer === "primary" ? 1.18 : 1.05);

    const x = (rand() * 2 - 1) * spreadW;
    const y = (rand() * 2 - 1) * spreadH;
    const angle = rand() * Math.PI * 2;

    nodes.push({
      index: i,
      layer,
      x,
      y,
      z,
      baseX: x,
      baseY: y,
      vx: Math.cos(angle) * speedScale,
      vy: Math.sin(angle) * speedScale,
      vz: (rand() - 0.5) * 0.03,
      phase: rand() * Math.PI * 2,
      driftFreq: 0.22 + rand() * 0.34,
      size,
      baseOpacity,
      connectionRadius: baseConnectionRadius * radiusMult * (0.9 + rand() * 0.2),
      colorR,
      colorG,
      colorB,
      activity: 0,
      offsetX: 0,
      offsetY: 0,
    });
  }

  return nodes;
}

export function stepNodes(
  nodes: NetworkNode[],
  dt: number,
  elapsed: number,
  halfW: number,
  halfH: number
): void {
  const clampedDt = Math.min(0.05, Math.max(0, dt));
  const damp = 1 - Math.exp(-clampedDt * 4.5);

  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    const padX = halfW * (n.layer === "distant" ? 1.48 : n.layer === "primary" ? 1.2 : 1.08);
    const padY = halfH * (n.layer === "distant" ? 1.48 : n.layer === "primary" ? 1.2 : 1.08);

    const swayX = Math.sin(elapsed * n.driftFreq + n.phase) * 0.06;
    const swayY = Math.cos(elapsed * n.driftFreq * 0.85 + n.phase * 1.3) * 0.05;

    n.baseX += (n.vx + swayX) * clampedDt;
    n.baseY += (n.vy + swayY) * clampedDt;

    // Soft wrap-around outside frustum margin so density stays balanced without abrupt teleport
    if (n.baseX > padX) n.baseX = -padX + 0.05;
    else if (n.baseX < -padX) n.baseX = padX - 0.05;
    if (n.baseY > padY) n.baseY = -padY + 0.05;
    else if (n.baseY < -padY) n.baseY = padY - 0.05;

    // Return temporary cursor displacement gently to zero
    n.offsetX *= 1 - damp;
    n.offsetY *= 1 - damp;
    n.x = n.baseX + n.offsetX;
    n.y = n.baseY + n.offsetY;

    // Natural decay of dynamic glow activity
    if (n.activity > 0.001) {
      n.activity *= Math.exp(-clampedDt * 2.1);
    } else {
      n.activity = 0;
    }
  }
}

export function computeExclusionMultiplier(
  screenX: number,
  screenY: number,
  zones: readonly ScreenExclusionZone[]
): number {
  let mult = 1;
  for (let i = 0; i < zones.length; i++) {
    const z = zones[i];
    if (z.radiusX <= 0 || z.radiusY <= 0) continue;
    const dx = (screenX - z.centerX) / z.radiusX;
    const dy = (screenY - z.centerY) / z.radiusY;
    const d2 = dx * dx + dy * dy;
    if (d2 < 1) {
      const t = Math.sqrt(d2);
      const smooth = t * t * (3 - 2 * t);
      const local = z.attenuation + (1 - z.attenuation) * smooth;
      if (local < mult) mult = local;
    }
  }
  return mult;
}

const NODE_VERTEX_SHADER = `
  attribute float aSize;
  attribute float aAlpha;
  attribute vec3 aColor;
  varying float vAlpha;
  varying vec3 vColor;
  uniform float uPixelRatio;

  void main() {
    vAlpha = aAlpha;
    vColor = aColor;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    float distScale = clamp(14.0 / max(2.5, -mvPosition.z), 0.55, 1.65);
    gl_PointSize = aSize * distScale * uPixelRatio * 2.2;
  }
`;

const NODE_FRAGMENT_SHADER = `
  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    vec2 centered = gl_PointCoord - vec2(0.5);
    float d = length(centered) * 2.0;
    if (d > 1.0) discard;
    float core = smoothstep(0.45, 0.0, d);
    float halo = pow(max(0.0, 1.0 - d), 2.4) * 0.55;
    float alpha = (core + halo) * vAlpha;
    gl_FragColor = vec4(vColor + core * 0.18, alpha);
  }
`;

export interface NodeRendererHandle {
  points: THREE.Points;
  sync: (
    nodes: NetworkNode[],
    camera: THREE.PerspectiveCamera,
    viewportW: number,
    viewportH: number,
    scrollY: number,
    pointerX: number,
    pointerY: number,
    zones: readonly ScreenExclusionZone[],
    dpr: number,
    hoverSyncBoost: number
  ) => void;
  getScreenPos: (index: number) => { x: number; y: number };
  dispose: () => void;
}

export function createNodeRenderer(maxNodes: number): NodeRendererHandle {
  const positions = new Float32Array(maxNodes * 3);
  const colors = new Float32Array(maxNodes * 3);
  const sizes = new Float32Array(maxNodes);
  const alphas = new Float32Array(maxNodes);
  const screenX = new Float32Array(maxNodes);
  const screenY = new Float32Array(maxNodes);

  const geometry = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(positions, 3);
  const colAttr = new THREE.BufferAttribute(colors, 3);
  const sizeAttr = new THREE.BufferAttribute(sizes, 1);
  const alphaAttr = new THREE.BufferAttribute(alphas, 1);

  geometry.setAttribute("position", posAttr);
  geometry.setAttribute("aColor", colAttr);
  geometry.setAttribute("aSize", sizeAttr);
  geometry.setAttribute("aAlpha", alphaAttr);

  const material = new THREE.ShaderMaterial({
    vertexShader: NODE_VERTEX_SHADER,
    fragmentShader: NODE_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPixelRatio: { value: 1 },
    },
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;

  const projVec = new THREE.Vector3();

  const sync: NodeRendererHandle["sync"] = (
    nodes,
    camera,
    viewportW,
    viewportH,
    scrollY,
    pointerX,
    pointerY,
    zones,
    dpr,
    hoverSyncBoost
  ) => {
    material.uniforms.uPixelRatio.value = dpr;
    const count = Math.min(nodes.length, maxNodes);
    geometry.setDrawRange(0, count);

    for (let i = 0; i < count; i++) {
      const n = nodes[i];
      const pConf = LAYER_PARALLAX[n.layer];
      const px = n.x + pointerX * pConf.pointer;
      const py = n.y - pointerY * pConf.pointer + scrollY * pConf.scroll;

      const i3 = i * 3;
      positions[i3] = px;
      positions[i3 + 1] = py;
      positions[i3 + 2] = n.z;

      projVec.set(px, py, n.z).project(camera);
      const sx = (projVec.x * 0.5 + 0.5) * viewportW;
      const sy = (-projVec.y * 0.5 + 0.5) * viewportH;
      screenX[i] = sx;
      screenY[i] = sy;

      const mask = computeExclusionMultiplier(sx, sy, zones);
      const act = Math.min(1.5, n.activity + hoverSyncBoost * (n.layer === "primary" ? 0.14 : 0.06));

      colors[i3] = Math.min(1, n.colorR + act * 0.25);
      colors[i3 + 1] = Math.min(1, n.colorG + act * 0.3);
      colors[i3 + 2] = Math.min(1, n.colorB + act * 0.28);

      sizes[i] = n.size * (1 + act * 0.45);
      alphas[i] = Math.min(0.92, (n.baseOpacity + act * 0.42) * mask);
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    sizeAttr.needsUpdate = true;
    alphaAttr.needsUpdate = true;
  };

  return {
    points,
    sync,
    getScreenPos: (index: number) => ({
      x: screenX[index] ?? -9999,
      y: screenY[index] ?? -9999,
    }),
    dispose: () => {
      geometry.dispose();
      material.dispose();
    },
  };
}
