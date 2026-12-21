import * as THREE from "three";
import { CYBER_RING_COLORS, DEG_TO_RAD } from "./constants";
import type { PerformanceSettings, RingConfig } from "./types";

export interface RingNodeInfo {
  angle: number;
  mesh: THREE.Mesh;
  baseEmissive: number;
  baseScale: number;
}

export interface OrbitalRingHandle {
  config: RingConfig;
  radius: number;
  tiltGroup: THREE.Group;
  spinGroup: THREE.Group;
  materials: THREE.Material[];
  nodes: RingNodeInfo[];
  highlightMaterial: THREE.MeshBasicMaterial | null;
  highlightGroup: THREE.Group | null;
  setVisibilityFactor: (factor: number) => void;
  dispose: () => void;
}

function createRingGradientTexture(colorA: string, colorB: string, highlight: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 4;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 256, 0);
    grad.addColorStop(0.0, colorA);
    grad.addColorStop(0.35, colorB);
    grad.addColorStop(0.5, highlight);
    grad.addColorStop(0.75, colorA);
    grad.addColorStop(1.0, colorA);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 4);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildOrbitalRing(
  config: RingConfig,
  ringIndex: number,
  perf: PerformanceSettings
): OrbitalRingHandle {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const nodes: RingNodeInfo[] = [];

  const tiltGroup = new THREE.Group();
  tiltGroup.name = `cyber-ring-tilt-${config.id}`;
  tiltGroup.rotation.set(
    config.tiltXDeg * perf.tiltScale * DEG_TO_RAD,
    config.tiltYDeg * perf.tiltScale * DEG_TO_RAD,
    config.tiltZDeg * DEG_TO_RAD
  );

  const spinGroup = new THREE.Group();
  spinGroup.name = `cyber-ring-spin-${config.id}`;
  tiltGroup.add(spinGroup);

  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  let highlightMaterial: THREE.MeshBasicMaterial | null = null;
  let highlightGroup: THREE.Group | null = null;

  const baseRadius = perf.ringRadii[ringIndex] ?? config.radius;
  const tubeRadius = config.tube * (perf.tier === "mobile" ? 0.85 : 1.0);

  const gradTex = createRingGradientTexture(
    config.primaryColor,
    config.secondaryColor,
    CYBER_RING_COLORS.metallicSilver
  );
  textures.push(gradTex);

  if (config.id === "inner") {
    // Ring 1: Thin polished metallic ring + asymmetric precision markings + circuit arcs
    const mainGeo = track(
      new THREE.TorusGeometry(baseRadius, tubeRadius, perf.radialSegments, perf.tubularSegments)
    );
    const mainMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: gradTex,
        color: "#FFFFFF",
        metalness: 0.82,
        roughness: 0.24,
        emissive: new THREE.Color(config.primaryColor),
        emissiveIntensity: config.emissiveIntensity,
        transparent: true,
        opacity: config.opacity,
      })
    );
    mainMat.userData.baseOpacity = config.opacity;
    mainMat.userData.baseEmissive = config.emissiveIntensity;
    spinGroup.add(new THREE.Mesh(mainGeo, mainMat));

    // Secondary delicate outer rim line
    const rimGeo = track(
      new THREE.TorusGeometry(baseRadius + 0.026, tubeRadius * 0.28, 6, perf.tubularSegments)
    );
    const rimMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: CYBER_RING_COLORS.accentCyan,
        transparent: true,
        opacity: 0.26,
      })
    );
    rimMat.userData.baseOpacity = 0.26;
    spinGroup.add(new THREE.Mesh(rimGeo, rimMat));

    // Asymmetric illuminated circuit-like arc segments
    const circuitArcs: Array<[number, number, string]> = [
      [0.25, 0.72, CYBER_RING_COLORS.accentCyan],
      [2.1, 0.52, CYBER_RING_COLORS.secondaryViolet],
      [4.2, 0.9, CYBER_RING_COLORS.cyberBlue],
    ];
    for (const [start, arcLen, color] of circuitArcs) {
      const arcGeo = track(
        new THREE.TorusGeometry(baseRadius + 0.026, tubeRadius * 0.72, 8, Math.max(20, Math.round(perf.tubularSegments * 0.25)), arcLen)
      );
      const arcMat = trackMat(
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.65,
        })
      );
      arcMat.userData.baseOpacity = 0.65;
      const arcMesh = new THREE.Mesh(arcGeo, arcMat);
      arcMesh.rotation.z = start;
      spinGroup.add(arcMesh);
    }

    // Precision tick markings via InstancedMesh (desktop/laptop)
    if (perf.enableDetailTicks) {
      const tickCount = 36;
      const tickGeo = track(new THREE.BoxGeometry(0.032, 0.0055, 0.0055));
      const tickMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: CYBER_RING_COLORS.secondaryViolet,
          transparent: true,
          opacity: 0.52,
        })
      );
      tickMat.userData.baseOpacity = 0.52;
      const ticks = new THREE.InstancedMesh(tickGeo, tickMat, tickCount);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < tickCount; i++) {
        const theta = (i / tickCount) * Math.PI * 2;
        const isMajor = i % 9 === 0 || i === 13 || i === 29;
        const r = baseRadius - 0.032;
        dummy.position.set(Math.cos(theta) * r, Math.sin(theta) * r, 0);
        dummy.rotation.set(0, 0, theta);
        dummy.scale.set(isMajor ? 1.7 : i % 3 === 0 ? 1.15 : 0.65, 1, 1);
        dummy.updateMatrix();
        ticks.setMatrixAt(i, dummy.matrix);
      }
      ticks.instanceMatrix.needsUpdate = true;
      spinGroup.add(ticks);
    }

    // Small precision connection nodes
    const nodeAngles = [0.25, 0.97, 2.62, 4.2, 5.1];
    const nodeGeo = track(new THREE.SphereGeometry(0.014, 10, 10));
    for (const angle of nodeAngles) {
      const nMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: "#FFFFFF",
          emissive: new THREE.Color(CYBER_RING_COLORS.accentCyan),
          emissiveIntensity: 0.85,
          roughness: 0.2,
          metalness: 0.4,
          transparent: true,
          opacity: 0.92,
        })
      );
      nMat.userData.baseOpacity = 0.92;
      const mesh = new THREE.Mesh(nodeGeo, nMat);
      mesh.position.set(Math.cos(angle) * (baseRadius + 0.024), Math.sin(angle) * (baseRadius + 0.024), 0);
      spinGroup.add(mesh);
      nodes.push({ angle, mesh, baseEmissive: 0.85, baseScale: 1 });
    }
  } else if (config.id === "middle") {
    // Ring 2: Tilted semi-transparent cyan & violet network orbit
    const mainGeo = track(
      new THREE.TorusGeometry(baseRadius, tubeRadius, perf.radialSegments, perf.tubularSegments)
    );
    const mainMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: gradTex,
        color: "#E2E8F0",
        metalness: 0.55,
        roughness: 0.3,
        emissive: new THREE.Color(CYBER_RING_COLORS.accentCyan),
        emissiveIntensity: config.emissiveIntensity,
        transparent: true,
        opacity: config.opacity,
      })
    );
    mainMat.userData.baseOpacity = config.opacity;
    mainMat.userData.baseEmissive = config.emissiveIntensity;
    spinGroup.add(new THREE.Mesh(mainGeo, mainMat));

    // Fine inner dashed-feel companion arcs
    const companionArcs: Array<[number, number]> = [
      [0.1, 1.35],
      [1.85, 0.78],
      [3.1, 1.2],
      [4.75, 0.9],
    ];
    for (const [start, arcLen] of companionArcs) {
      const geo = track(
        new THREE.TorusGeometry(baseRadius - 0.045, tubeRadius * 0.42, 6, Math.max(20, Math.round(perf.tubularSegments * 0.3)), arcLen)
      );
      const mat = trackMat(
        new THREE.MeshBasicMaterial({
          color: CYBER_RING_COLORS.secondaryViolet,
          transparent: true,
          opacity: 0.34,
        })
      );
      mat.userData.baseOpacity = 0.34;
      const m = new THREE.Mesh(geo, mat);
      m.rotation.z = start;
      spinGroup.add(m);
    }

    // Illuminated network nodes along Ring 2
    const nodeAngles = [0.1, 1.45, 2.35, 3.45, 4.75, 5.55];
    const nodeGeo = track(new THREE.SphereGeometry(0.017, 10, 10));
    for (let i = 0; i < nodeAngles.length; i++) {
      const angle = nodeAngles[i];
      const color = i % 2 === 0 ? CYBER_RING_COLORS.accentCyan : CYBER_RING_COLORS.primaryPurple;
      const nMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: "#F8FAFC",
          emissive: new THREE.Color(color),
          emissiveIntensity: 0.9,
          roughness: 0.15,
          metalness: 0.3,
          transparent: true,
          opacity: 0.95,
        })
      );
      nMat.userData.baseOpacity = 0.95;
      const mesh = new THREE.Mesh(nodeGeo, nMat);
      mesh.position.set(Math.cos(angle) * baseRadius, Math.sin(angle) * baseRadius, 0);
      spinGroup.add(mesh);
      nodes.push({ angle, mesh, baseEmissive: 0.9, baseScale: 1 });
    }
  } else {
    // Ring 3: Broken metallic outer cyber orbit with technical markings & moving highlight
    const segments: Array<[number, number, number]> = [
      [0.12, 1.08, 1.0],
      [1.52, 0.56, 0.72],
      [2.38, 1.24, 1.05],
      [3.92, 0.44, 0.65],
      [4.66, 0.95, 0.95],
      [5.85, 0.28, 0.6],
    ];
    for (const [start, arcLen, tubeMult] of segments) {
      const arcGeo = track(
        new THREE.TorusGeometry(
          baseRadius,
          tubeRadius * tubeMult,
          perf.radialSegments,
          Math.max(16, Math.round((arcLen / (Math.PI * 2)) * perf.tubularSegments)),
          arcLen
        )
      );
      const arcMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: gradTex,
          color: CYBER_RING_COLORS.metallicSilver,
          metalness: 0.9,
          roughness: 0.22,
          emissive: new THREE.Color(CYBER_RING_COLORS.cyberBlue),
          emissiveIntensity: config.emissiveIntensity,
          transparent: true,
          opacity: config.opacity,
        })
      );
      arcMat.userData.baseOpacity = config.opacity;
      arcMat.userData.baseEmissive = config.emissiveIntensity;
      const mesh = new THREE.Mesh(arcGeo, arcMat);
      mesh.rotation.z = start;
      spinGroup.add(mesh);
    }

    // Subtle moving highlight arc on outer orbit
    highlightGroup = new THREE.Group();
    const hlGeo = track(
      new THREE.TorusGeometry(baseRadius + 0.008, tubeRadius * 0.72, 8, 28, 0.42)
    );
    highlightMaterial = trackMat(
      new THREE.MeshBasicMaterial({
        color: CYBER_RING_COLORS.accentCyan,
        transparent: true,
        opacity: 0.55,
      })
    );
    highlightMaterial.userData.baseOpacity = 0.55;
    highlightGroup.add(new THREE.Mesh(hlGeo, highlightMaterial));
    spinGroup.add(highlightGroup);

    // Subtle thin guide circle trace (broken minimal feel)
    const guideGeo = track(
      new THREE.TorusGeometry(baseRadius + 0.055, tubeRadius * 0.2, 6, perf.tubularSegments)
    );
    const guideMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: CYBER_RING_COLORS.metallicSilver,
        transparent: true,
        opacity: 0.14,
      })
    );
    guideMat.userData.baseOpacity = 0.14;
    spinGroup.add(new THREE.Mesh(guideGeo, guideMat));

    // Technical outer bracket ticks (desktop/laptop)
    if (perf.enableDetailTicks) {
      const tickCount = 24;
      const tickGeo = track(new THREE.BoxGeometry(0.045, 0.006, 0.006));
      const tickMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: CYBER_RING_COLORS.metallicSilver,
          transparent: true,
          opacity: 0.42,
        })
      );
      tickMat.userData.baseOpacity = 0.42;
      const ticks = new THREE.InstancedMesh(tickGeo, tickMat, tickCount);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < tickCount; i++) {
        const theta = (i / tickCount) * Math.PI * 2 + 0.12;
        const r = baseRadius + 0.048;
        dummy.position.set(Math.cos(theta) * r, Math.sin(theta) * r, 0);
        dummy.rotation.set(0, 0, theta);
        dummy.scale.set(i % 6 === 0 ? 1.55 : i % 2 === 0 ? 0.9 : 0.45, 1, 1);
        dummy.updateMatrix();
        ticks.setMatrixAt(i, dummy.matrix);
      }
      ticks.instanceMatrix.needsUpdate = true;
      spinGroup.add(ticks);
    }

    // Small connection points at arc ends
    const nodeAngles = [0.12, 1.2, 2.38, 3.62, 4.66, 5.61];
    const nodeGeo = track(new THREE.SphereGeometry(0.016, 10, 10));
    for (let i = 0; i < nodeAngles.length; i++) {
      const angle = nodeAngles[i];
      const nMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: "#FFFFFF",
          emissive: new THREE.Color(
            i % 3 === 0
              ? CYBER_RING_COLORS.accentCyan
              : i % 3 === 1
              ? CYBER_RING_COLORS.cyberBlue
              : CYBER_RING_COLORS.metallicSilver
          ),
          emissiveIntensity: 0.72,
          roughness: 0.2,
          metalness: 0.5,
          transparent: true,
          opacity: 0.9,
        })
      );
      nMat.userData.baseOpacity = 0.9;
      const mesh = new THREE.Mesh(nodeGeo, nMat);
      mesh.position.set(Math.cos(angle) * baseRadius, Math.sin(angle) * baseRadius, 0);
      spinGroup.add(mesh);
      nodes.push({ angle, mesh, baseEmissive: 0.72, baseScale: 1 });
    }
  }

  const setVisibilityFactor = (factor: number) => {
    const f = Math.min(1, Math.max(0, factor));
    for (const mat of materials) {
      const baseOp = typeof mat.userData.baseOpacity === "number" ? mat.userData.baseOpacity : 1;
      mat.opacity = baseOp * f;
    }
  };

  return {
    config,
    radius: baseRadius,
    tiltGroup,
    spinGroup,
    materials,
    nodes,
    highlightMaterial,
    highlightGroup,
    setVisibilityFactor,
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      for (const t of textures) t.dispose();
    },
  };
}
