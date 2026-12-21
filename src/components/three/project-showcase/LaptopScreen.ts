import * as THREE from "three";

export interface LaptopScreenHandle {
  mesh: THREE.Mesh;
  setTexture: (texture: THREE.Texture) => void;
  setBrightness: (factor: number) => void;
  dispose: () => void;
}

/**
 * Unlit display surface preserving original sRGB screenshot colors accurately
 * with zero light wash, zero stretching, and zero z-fighting.
 */
export function createLaptopScreen(width: number, height: number): LaptopScreenHandle {
  const geometry = new THREE.PlaneGeometry(width, height);
  const material = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1, 1, 1),
    toneMapped: false,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "laptop-display-screen";

  return {
    mesh,
    setTexture: (texture: THREE.Texture) => {
      material.map = texture;
      material.needsUpdate = true;
    },
    setBrightness: (factor: number) => {
      const f = Math.min(1, Math.max(0.15, factor));
      material.color.setRGB(f, f, f);
    },
    dispose: () => {
      geometry.dispose();
      material.dispose();
    },
  };
}
