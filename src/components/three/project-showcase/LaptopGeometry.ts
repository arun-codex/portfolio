import * as THREE from "three";
import { LAPTOP_COLORS, LAPTOP_DIMENSIONS } from "./constants";
import { createLaptopKeyboard } from "./LaptopKeyboard";
import type { LaptopMaterialSet } from "./LaptopMaterials";

function createRoundedSlabShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

export interface LaptopModelHandle {
  rootGroup: THREE.Group;
  hingeGroup: THREE.Group;
  screenAnchor: THREE.Object3D;
  screenWidth: number;
  screenHeight: number;
  dispose: () => void;
}

export function buildLaptopModel(
  materials: LaptopMaterialSet,
  curveSegments: number,
  bevelSegments: number,
  detailedKeyboard: boolean
): LaptopModelHandle {
  const {
    baseWidth,
    baseDepth,
    baseThickness,
    baseRadius,
    lidWidth,
    lidHeight,
    lidThickness,
    screenMarginX,
    screenMarginTop,
    screenMarginBottom,
    hingeRadius,
  } = LAPTOP_DIMENSIONS;

  const geometries: THREE.BufferGeometry[] = [];
  const extraMaterials: THREE.Material[] = [];
  const trackG = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackM = <T extends THREE.Material>(m: T): T => {
    extraMaterials.push(m);
    return m;
  };

  const rootGroup = new THREE.Group();
  rootGroup.name = "arunx-3d-laptop";

  // ── 1. LOWER CHASSIS BASE ──────────────────────────────────────
  const baseShape = createRoundedSlabShape(baseWidth, baseDepth, baseRadius);
  const baseGeo = trackG(
    new THREE.ExtrudeGeometry(baseShape, {
      depth: baseThickness,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.018,
      bevelSegments,
      curveSegments,
    })
  );
  // Orient horizontally in XZ plane centered at origin
  baseGeo.rotateX(-Math.PI / 2);
  baseGeo.translate(0, -baseThickness / 2, 0);
  const baseMesh = new THREE.Mesh(baseGeo, materials.chassisMat);
  rootGroup.add(baseMesh);

  // Subtle metallic front-edge lip trim
  const trimGeo = trackG(new THREE.BoxGeometry(baseWidth - 0.3, 0.01, 0.02));
  const trimMesh = new THREE.Mesh(trimGeo, materials.edgeMat);
  trimMesh.position.set(0, baseThickness / 2 + 0.015, baseDepth / 2 + 0.005);
  rootGroup.add(trimMesh);

  // Side USB-C / port details
  const portMat = trackM(
    new THREE.MeshBasicMaterial({ color: "#05070B" })
  );
  const portGeo = trackG(new THREE.BoxGeometry(0.012, 0.024, 0.1));
  for (const side of [-1, 1]) {
    for (const zOff of [-0.62, -0.44]) {
      const port = new THREE.Mesh(portGeo, portMat);
      port.position.set(side * (baseWidth / 2 + 0.017), 0, zOff);
      rootGroup.add(port);
    }
  }

  // Centered glass trackpad
  const padGeo = trackG(new THREE.BoxGeometry(1.12, 0.01, 0.68));
  const padMesh = new THREE.Mesh(padGeo, materials.trackpadMat);
  padMesh.position.set(0, baseThickness / 2 + 0.014, 0.66);
  rootGroup.add(padMesh);

  // Subtle speaker grille strips flanking the keyboard
  const speakerMat = trackM(
    new THREE.MeshBasicMaterial({ color: "#0C1018", transparent: true, opacity: 0.72 })
  );
  const spkGeo = trackG(new THREE.BoxGeometry(0.11, 0.006, 0.96));
  for (const side of [-1, 1]) {
    const spk = new THREE.Mesh(spkGeo, speakerMat);
    spk.position.set(side * (baseWidth / 2 - 0.17), baseThickness / 2 + 0.017, -0.36);
    rootGroup.add(spk);
  }

  // Instanced keyboard deck
  const keyboard = createLaptopKeyboard(materials, detailedKeyboard);
  keyboard.group.position.y = 0.01;
  rootGroup.add(keyboard.group);

  // ── 2. PHYSICAL REAR HINGE ─────────────────────────────────────
  const hingeGeo = trackG(new THREE.CylinderGeometry(hingeRadius, hingeRadius, baseWidth * 0.72, 16));
  hingeGeo.rotateZ(Math.PI / 2);
  const hingeBar = new THREE.Mesh(hingeGeo, materials.hingeMat);
  hingeBar.position.set(0, baseThickness / 2 + 0.01, -baseDepth / 2 + 0.03);
  rootGroup.add(hingeBar);

  // ── 3. HINGED DISPLAY LID ──────────────────────────────────────
  // Pivot accurately located at rear hinge axis so opening rotates naturally without floating/clipping
  const hingeGroup = new THREE.Group();
  hingeGroup.name = "laptop-lid-hinge";
  hingeGroup.position.set(0, baseThickness / 2 + 0.01, -baseDepth / 2 + 0.03);
  rootGroup.add(hingeGroup);

  const lidShape = createRoundedSlabShape(lidWidth, lidHeight, baseRadius);
  const lidGeo = trackG(
    new THREE.ExtrudeGeometry(lidShape, {
      depth: lidThickness,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.014,
      bevelSegments,
      curveSegments,
    })
  );
  // Lid extends upward from hinge (y = 0 -> y = lidHeight)
  lidGeo.translate(0, lidHeight / 2, -lidThickness / 2);
  const lidMesh = new THREE.Mesh(lidGeo, materials.chassisMat);
  hingeGroup.add(lidMesh);

  // Outer rear AX monogram emblem
  const monoGeo = trackG(new THREE.PlaneGeometry(0.62, 0.62));
  monoGeo.rotateY(Math.PI);
  const monoMesh = new THREE.Mesh(monoGeo, materials.monogramMat);
  monoMesh.position.set(0, lidHeight * 0.52, -lidThickness / 2 - 0.016);
  hingeGroup.add(monoMesh);

  // Front dark screen bezel frame
  const bezelGeo = trackG(new THREE.PlaneGeometry(lidWidth - 0.08, lidHeight - 0.08));
  const bezelMesh = new THREE.Mesh(bezelGeo, materials.bezelMat);
  bezelMesh.position.set(0, lidHeight / 2, lidThickness / 2 + 0.016);
  hingeGroup.add(bezelMesh);

  // Tiny centered webcam lens detail
  const camGeo = trackG(new THREE.CircleGeometry(0.022, 14));
  const camMat = trackM(new THREE.MeshBasicMaterial({ color: LAPTOP_COLORS.accentCyan }));
  const camMesh = new THREE.Mesh(camGeo, camMat);
  camMesh.position.set(0, lidHeight - 0.085, lidThickness / 2 + 0.018);
  hingeGroup.add(camMesh);

  // Subtle glowing indicator LED near hinge
  const ledGeo = trackG(new THREE.CircleGeometry(0.01, 10));
  const ledMat = trackM(new THREE.MeshBasicMaterial({ color: LAPTOP_COLORS.accentPurple }));
  const ledMesh = new THREE.Mesh(ledGeo, ledMat);
  ledMesh.position.set(0.08, lidHeight - 0.085, lidThickness / 2 + 0.018);
  hingeGroup.add(ledMesh);

  // Exact display panel anchor
  const screenWidth = lidWidth - screenMarginX * 2;
  const screenHeight = lidHeight - screenMarginTop - screenMarginBottom;
  const screenAnchor = new THREE.Object3D();
  screenAnchor.position.set(
    0,
    screenMarginBottom + screenHeight / 2,
    lidThickness / 2 + 0.02
  );
  hingeGroup.add(screenAnchor);

  // Center entire laptop vertically so it frames cleanly around origin
  rootGroup.position.set(0, -0.52, 0);

  return {
    rootGroup,
    hingeGroup,
    screenAnchor,
    screenWidth,
    screenHeight,
    dispose: () => {
      keyboard.dispose();
      for (const g of geometries) g.dispose();
      for (const m of extraMaterials) m.dispose();
    },
  };
}
