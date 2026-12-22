import * as THREE from "three";
import { CARD_DIMENSIONS } from "./constants";

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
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

function normalizeFaceUVs(geometry: THREE.BufferGeometry, w: number, h: number): void {
  const pos = geometry.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uvs[i * 2] = (x + w / 2) / w;
    uvs[i * 2 + 1] = (y + h / 2) / h;
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
}

export interface CardGeometrySet {
  bodyGeo: THREE.BufferGeometry;
  frontFaceGeo: THREE.BufferGeometry;
  backFaceGeo: THREE.BufferGeometry;
  slotRimGeo: THREE.BufferGeometry;
  dispose: () => void;
}

export function createCardGeometries(
  curveSegments: number,
  bevelSegments: number
): CardGeometrySet {
  const {
    width,
    height,
    thickness,
    bevelThickness,
    bevelSize,
    cornerRadius,
    slotWidth,
    slotHeight,
    slotOffsetFromTop,
  } = CARD_DIMENSIONS;

  const bodyShape = createRoundedRectShape(width, height, cornerRadius);

  // Realistic rounded slot hole near the top edge for the metallic clasp
  const slotCenterY = height / 2 - slotOffsetFromTop;
  const sw = slotWidth / 2;
  const sh = slotHeight / 2;
  const hole = new THREE.Path();
  hole.absarc(-sw + sh, slotCenterY, sh, Math.PI * 0.5, Math.PI * 1.5, false);
  hole.absarc(sw - sh, slotCenterY, sh, Math.PI * 1.5, Math.PI * 0.5, false);
  hole.closePath();
  bodyShape.holes.push(hole);

  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments,
    curveSegments,
  });
  // Center along Z so front is at +halfDepth and back is at -halfDepth
  bodyGeo.translate(0, 0, -thickness / 2);
  bodyGeo.computeVertexNormals();

  // Recessed smooth face plates with normalized [0..1] UVs so textures are never mirrored or distorted
  const facePad = 0.01;
  const faceShape = createRoundedRectShape(width - facePad, height - facePad, cornerRadius - 0.008);
  const faceHole = new THREE.Path();
  faceHole.absarc(-sw + sh, slotCenterY, sh, Math.PI * 0.5, Math.PI * 1.5, false);
  faceHole.absarc(sw - sh, slotCenterY, sh, Math.PI * 1.5, Math.PI * 0.5, false);
  faceHole.closePath();
  faceShape.holes.push(faceHole);

  const frontFaceGeo = new THREE.ShapeGeometry(faceShape, curveSegments);
  normalizeFaceUVs(frontFaceGeo, width - facePad, height - facePad);
  const zOffset = thickness / 2 + bevelThickness + 0.002;
  frontFaceGeo.translate(0, 0, zOffset);

  const backFaceGeo = new THREE.ShapeGeometry(faceShape, curveSegments);
  normalizeFaceUVs(backFaceGeo, width - facePad, height - facePad);
  // Rotate around Y by PI so back-side text reads normally (not mirrored!) when card flips 180°
  backFaceGeo.rotateY(Math.PI);
  backFaceGeo.translate(0, 0, -zOffset);

  // Subtle metallic collar rim around attachment slot
  const slotRimGeo = new THREE.TorusGeometry(0.085, 0.012, 8, 20);
  slotRimGeo.scale(2.4, 0.72, 1.4);
  slotRimGeo.translate(0, slotCenterY, 0);

  return {
    bodyGeo,
    frontFaceGeo,
    backFaceGeo,
    slotRimGeo,
    dispose: () => {
      bodyGeo.dispose();
      frontFaceGeo.dispose();
      backFaceGeo.dispose();
      slotRimGeo.dispose();
    },
  };
}
