import * as THREE from "three";
import { LAPTOP_DIMENSIONS } from "./constants";
import type { LaptopMaterialSet } from "./LaptopMaterials";

export interface LaptopKeyboardHandle {
  group: THREE.Group;
  dispose: () => void;
}

interface KeyDef {
  x: number;
  z: number;
  w: number;
  d: number;
}

function generateKeyLayout(): KeyDef[] {
  const keys: KeyDef[] = [];
  const kbWidth = LAPTOP_DIMENSIONS.baseWidth - 0.56;
  const startZ = -0.78;
  const rowGap = 0.2;
  const keyH = 0.165;
  const gap = 0.032;

  // Rows 0..3: standard staggered rows (function row + number + qwerty + home + zxcv)
  const rowCounts = [13, 13, 12, 11];
  for (let r = 0; r < rowCounts.length; r++) {
    const n = rowCounts[r];
    const z = startZ + r * rowGap;
    const keyW = (kbWidth - gap * (n - 1)) / n;
    for (let c = 0; c < n; c++) {
      const x = -kbWidth / 2 + keyW / 2 + c * (keyW + gap);
      keys.push({ x, z, w: keyW, d: r === 0 ? keyH * 0.78 : keyH });
    }
  }

  // Row 4: modifiers + wide spacebar + arrow cluster
  const z4 = startZ + 4 * rowGap + 0.015;
  const bottomUnits: Array<{ u: number }> = [
    { u: 1.25 },
    { u: 1.1 },
    { u: 1.25 },
    { u: 5.2 }, // spacebar
    { u: 1.2 },
    { u: 1.0 },
    { u: 1.0 },
    { u: 1.0 },
  ];
  const totalU = bottomUnits.reduce((s, item) => s + item.u, 0);
  const availW = kbWidth - gap * (bottomUnits.length - 1);
  let cursorX = -kbWidth / 2;
  for (const item of bottomUnits) {
    const w = (item.u / totalU) * availW;
    keys.push({ x: cursorX + w / 2, z: z4, w, d: keyH });
    cursorX += w + gap;
  }

  return keys;
}

/**
 * Single InstancedMesh keyboard (1 draw call for all ~57 raised keycaps)
 * paired with a subtle recessed tray and soft backlight plane.
 */
export function createLaptopKeyboard(
  materials: LaptopMaterialSet,
  detailed: boolean
): LaptopKeyboardHandle {
  const group = new THREE.Group();
  group.name = "laptop-keyboard";

  const geometries: THREE.BufferGeometry[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  const kbY = LAPTOP_DIMENSIONS.baseThickness / 2 + 0.008;

  // Recessed dark keyboard well
  const wellGeo = track(new THREE.BoxGeometry(LAPTOP_DIMENSIONS.baseWidth - 0.48, 0.014, 1.08));
  const wellMesh = new THREE.Mesh(wellGeo, materials.bezelMat);
  wellMesh.position.set(0, kbY - 0.006, -0.36);
  group.add(wellMesh);

  // Subtle cyan/purple under-key glow strip
  const backGeo = track(new THREE.PlaneGeometry(LAPTOP_DIMENSIONS.baseWidth - 0.56, 0.96));
  backGeo.rotateX(-Math.PI / 2);
  const backMesh = new THREE.Mesh(backGeo, materials.accentBacklightMat);
  backMesh.position.set(0, kbY + 0.002, -0.36);
  group.add(backMesh);

  if (detailed) {
    const keys = generateKeyLayout();
    const keyGeo = track(new THREE.BoxGeometry(1, 0.024, 1));
    const instanced = new THREE.InstancedMesh(keyGeo, materials.keyboardMat, keys.length);
    const dummy = new THREE.Object3D();

    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      dummy.position.set(k.x, kbY + 0.014, k.z);
      dummy.scale.set(k.w, 1, k.d);
      dummy.updateMatrix();
      instanced.setMatrixAt(i, dummy.matrix);
    }
    instanced.instanceMatrix.needsUpdate = true;
    group.add(instanced);
  } else {
    // Simplified low-quality keyboard slab
    const slabGeo = track(new THREE.BoxGeometry(LAPTOP_DIMENSIONS.baseWidth - 0.56, 0.02, 0.95));
    const slab = new THREE.Mesh(slabGeo, materials.keyboardMat);
    slab.position.set(0, kbY + 0.01, -0.36);
    group.add(slab);
  }

  return {
    group,
    dispose: () => {
      for (const g of geometries) g.dispose();
    },
  };
}
