import * as THREE from "three";
import { LAPTOP_COLORS } from "./constants";

export interface LaptopMaterialSet {
  chassisMat: THREE.MeshStandardMaterial;
  edgeMat: THREE.MeshStandardMaterial;
  bezelMat: THREE.MeshStandardMaterial;
  keyboardMat: THREE.MeshStandardMaterial;
  trackpadMat: THREE.MeshStandardMaterial;
  accentBacklightMat: THREE.MeshBasicMaterial;
  hingeMat: THREE.MeshStandardMaterial;
  monogramMat: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export function createLaptopMaterials(): LaptopMaterialSet {
  const chassisMat = new THREE.MeshStandardMaterial({
    color: LAPTOP_COLORS.chassis,
    metalness: 0.78,
    roughness: 0.34,
  });

  const edgeMat = new THREE.MeshStandardMaterial({
    color: LAPTOP_COLORS.darkAluminium,
    metalness: 0.84,
    roughness: 0.28,
  });

  const bezelMat = new THREE.MeshStandardMaterial({
    color: LAPTOP_COLORS.bezel,
    metalness: 0.22,
    roughness: 0.26,
  });

  const keyboardMat = new THREE.MeshStandardMaterial({
    color: LAPTOP_COLORS.keyboard,
    metalness: 0.14,
    roughness: 0.7,
  });

  const trackpadMat = new THREE.MeshStandardMaterial({
    color: LAPTOP_COLORS.trackpad,
    metalness: 0.42,
    roughness: 0.38,
  });

  const accentBacklightMat = new THREE.MeshBasicMaterial({
    color: LAPTOP_COLORS.accentCyan,
    transparent: true,
    opacity: 0.18,
  });

  const hingeMat = new THREE.MeshStandardMaterial({
    color: LAPTOP_COLORS.metallicEdge,
    metalness: 0.88,
    roughness: 0.24,
  });

  // Subtle engraved AX monogram texture on outer lid back
  const monoCanvas = document.createElement("canvas");
  monoCanvas.width = 256;
  monoCanvas.height = 256;
  const ctx = monoCanvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);
    ctx.strokeStyle = "rgba(167, 139, 250, 0.55)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(42, 42, 172, 172, 32);
    ctx.stroke();

    ctx.fillStyle = "rgba(226, 232, 240, 0.75)";
    ctx.font = "700 84px 'Space Grotesk', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("AX", 128, 132);
  }
  const monoTex = new THREE.CanvasTexture(monoCanvas);
  monoTex.colorSpace = THREE.SRGBColorSpace;
  const monogramMat = new THREE.MeshBasicMaterial({
    map: monoTex,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });

  return {
    chassisMat,
    edgeMat,
    bezelMat,
    keyboardMat,
    trackpadMat,
    accentBacklightMat,
    hingeMat,
    monogramMat,
    dispose: () => {
      monoTex.dispose();
      chassisMat.dispose();
      edgeMat.dispose();
      bezelMat.dispose();
      keyboardMat.dispose();
      trackpadMat.dispose();
      accentBacklightMat.dispose();
      hingeMat.dispose();
      monogramMat.dispose();
    },
  };
}
