import * as THREE from "three";
import { CYBER_RING_COLORS } from "./constants";

export interface RingLightingRig {
  group: THREE.Group;
  rimLight: THREE.DirectionalLight;
  accentLight: THREE.PointLight;
  dispose: () => void;
}

/**
 * Restrained studio-like lighting rig tailored for metallic purple, blue, cyan,
 * and silver orbital rings against a dark background (#0B0F14).
 * Zero real-time shadow maps for maximum performance.
 */
export function createRingLighting(): RingLightingRig {
  const group = new THREE.Group();
  group.name = "cyber-ring-lighting";

  const ambient = new THREE.AmbientLight("#CBD5E1", 0.55);
  group.add(ambient);

  const keyLight = new THREE.DirectionalLight("#E2E8F0", 1.35);
  keyLight.position.set(-3.2, 3.6, 4.5);
  group.add(keyLight);

  const rimLight = new THREE.DirectionalLight(CYBER_RING_COLORS.accentCyan, 1.05);
  rimLight.position.set(3.8, -1.8, 2.8);
  group.add(rimLight);

  const violetFill = new THREE.DirectionalLight(CYBER_RING_COLORS.primaryPurple, 0.85);
  violetFill.position.set(-2.5, -3.0, 1.5);
  group.add(violetFill);

  const accentLight = new THREE.PointLight(CYBER_RING_COLORS.secondaryViolet, 1.6, 9, 1.8);
  accentLight.position.set(0, 0.6, 2.2);
  group.add(accentLight);

  return {
    group,
    rimLight,
    accentLight,
    dispose: () => {
      ambient.dispose();
      keyLight.dispose();
      rimLight.dispose();
      violetFill.dispose();
      accentLight.dispose();
    },
  };
}
