import * as THREE from "three";
import { LAPTOP_COLORS } from "./constants";

export interface LaptopLightingRig {
  group: THREE.Group;
  rimLight: THREE.DirectionalLight;
  accentLight: THREE.PointLight;
  dispose: () => void;
}

/**
 * Restrained studio product lighting separating midnight-graphite aluminum edges
 * cleanly from the transparent cyber network background — zero shadow maps.
 */
export function createLaptopLighting(): LaptopLightingRig {
  const group = new THREE.Group();
  group.name = "laptop-studio-lighting";

  const ambient = new THREE.AmbientLight("#CBD5E1", 0.72);
  group.add(ambient);

  const keyLight = new THREE.DirectionalLight("#F8FAFC", 1.65);
  keyLight.position.set(-3.8, 5.2, 5.5);
  group.add(keyLight);

  const rimLight = new THREE.DirectionalLight(LAPTOP_COLORS.accentCyan, 1.0);
  rimLight.position.set(4.2, 2.0, 2.6);
  group.add(rimLight);

  const violetFill = new THREE.DirectionalLight(LAPTOP_COLORS.accentPurple, 0.95);
  violetFill.position.set(-3.5, 1.2, -3.5);
  group.add(violetFill);

  const accentLight = new THREE.PointLight("#E2E8F0", 1.35, 12, 1.5);
  accentLight.position.set(0.6, 2.4, 3.6);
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
