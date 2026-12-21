import * as THREE from "three";
import { CARD_COLORS } from "./constants";

export interface CardMaterialSet {
  bodyMaterial: THREE.MeshPhysicalMaterial;
  frontMaterial: THREE.MeshPhysicalMaterial;
  backMaterial: THREE.MeshPhysicalMaterial;
  slotRimMaterial: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createCardMaterials(
  frontMap: THREE.Texture,
  backMap: THREE.Texture
): CardMaterialSet {
  const bodyMaterial = new THREE.MeshPhysicalMaterial({
    color: CARD_COLORS.darkMetallic,
    metalness: 0.72,
    roughness: 0.28,
    clearcoat: 0.35,
    clearcoatRoughness: 0.2,
  });

  const frontMaterial = new THREE.MeshPhysicalMaterial({
    map: frontMap,
    color: "#FFFFFF",
    metalness: 0.18,
    roughness: 0.36,
    clearcoat: 0.42,
    clearcoatRoughness: 0.22,
  });

  const backMaterial = new THREE.MeshPhysicalMaterial({
    map: backMap,
    color: "#FFFFFF",
    metalness: 0.16,
    roughness: 0.38,
    clearcoat: 0.38,
    clearcoatRoughness: 0.24,
  });

  const slotRimMaterial = new THREE.MeshStandardMaterial({
    color: CARD_COLORS.metallicSilver,
    metalness: 0.9,
    roughness: 0.26,
  });

  return {
    bodyMaterial,
    frontMaterial,
    backMaterial,
    slotRimMaterial,
    dispose: () => {
      bodyMaterial.dispose();
      frontMaterial.dispose();
      backMaterial.dispose();
      slotRimMaterial.dispose();
    },
  };
}
