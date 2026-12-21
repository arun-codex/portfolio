import * as THREE from "three";
import { CARD_COLORS } from "./constants";

export interface CardLightingRig {
  group: THREE.Group;
  pointerLight: THREE.PointLight;
  rimLight: THREE.DirectionalLight;
  dispose: () => void;
}

/**
 * Studio-style lightweight lighting rig designed to separate the dark satin badge
 * cleanly from the cyber network background without expensive real-time shadow maps.
 */
export function createCardLighting(): CardLightingRig {
  const group = new THREE.Group();
  group.name = "id-card-lighting";

  const ambient = new THREE.AmbientLight("#CBD5E1", 0.65);
  group.add(ambient);

  const keyLight = new THREE.DirectionalLight("#F8FAFC", 1.55);
  keyLight.position.set(-2.5, 4.0, 5.2);
  group.add(keyLight);

  const rimLight = new THREE.DirectionalLight(CARD_COLORS.mutedCyan, 0.95);
  rimLight.position.set(3.4, -1.6, 2.4);
  group.add(rimLight);

  const violetBack = new THREE.DirectionalLight(CARD_COLORS.primaryViolet, 0.9);
  violetBack.position.set(-3.0, 1.5, -4.0);
  group.add(violetBack);

  const pointerLight = new THREE.PointLight("#E2E8F0", 1.25, 9, 1.6);
  pointerLight.position.set(0.4, 0.8, 3.2);
  group.add(pointerLight);

  return {
    group,
    pointerLight,
    rimLight,
    dispose: () => {
      ambient.dispose();
      keyLight.dispose();
      rimLight.dispose();
      violetBack.dispose();
      pointerLight.dispose();
    },
  };
}
