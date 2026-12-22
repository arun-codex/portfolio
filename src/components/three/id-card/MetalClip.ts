import * as THREE from "three";
import { CARD_COLORS } from "./constants";

export interface MetalClipHandle {
  group: THREE.Group;
  dispose: () => void;
}

/**
 * Brushed titanium / silver swivel clasp connecting the woven fabric lanyard
 * cleanly into the ID card attachment slot.
 */
export function createMetalClip(): MetalClipHandle {
  const group = new THREE.Group();
  group.name = "id-card-metal-clip";

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackG = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackM = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const brushedSilver = trackM(
    new THREE.MeshStandardMaterial({
      color: CARD_COLORS.metallicSilver,
      metalness: 0.92,
      roughness: 0.28,
    })
  );

  const darkTitanium = trackM(
    new THREE.MeshStandardMaterial({
      color: "#394457",
      metalness: 0.85,
      roughness: 0.34,
    })
  );

  // Upper flat strap crimp buckle
  const buckleGeo = trackG(new THREE.BoxGeometry(0.28, 0.085, 0.075));
  const buckle = new THREE.Mesh(buckleGeo, darkTitanium);
  buckle.position.set(0, 0.14, 0);
  group.add(buckle);

  // Top metallic accent ridge
  const ridgeGeo = trackG(new THREE.BoxGeometry(0.25, 0.02, 0.085));
  const ridge = new THREE.Mesh(ridgeGeo, brushedSilver);
  ridge.position.set(0, 0.14, 0);
  group.add(ridge);

  // Swivel stem connecting buckle to loop
  const stemGeo = trackG(new THREE.CylinderGeometry(0.032, 0.038, 0.095, 14));
  const stem = new THREE.Mesh(stemGeo, brushedSilver);
  stem.position.set(0, 0.06, 0);
  group.add(stem);

  // Swivel collar ring
  const collarGeo = trackG(new THREE.TorusGeometry(0.048, 0.012, 8, 18));
  collarGeo.rotateX(Math.PI / 2);
  const collar = new THREE.Mesh(collarGeo, darkTitanium);
  collar.position.set(0, 0.025, 0);
  group.add(collar);

  // Minimal lobster-style oval clasp hook entering the card slot
  const hookGeo = trackG(new THREE.TorusGeometry(0.072, 0.016, 10, 22));
  hookGeo.scale(0.9, 1.35, 1);
  const hook = new THREE.Mesh(hookGeo, brushedSilver);
  hook.position.set(0, -0.07, 0);
  group.add(hook);

  return {
    group,
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
