/**
 * Rounded-rectangle lens field adapted from xenitV1/liquid-glass-skill.
 * See docs/LIQUID_GLASS_SOURCE.md for MIT attribution.
 * Neutral centre; inward displacement at the rim only.
 */
export function createLensMap(width: number, height: number, radius: number, bezel: number) {
  const pixels = new Uint8ClampedArray(width * height * 4);
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.max(0, Math.min(radius, hw, hh));
  const rim = Math.max(1, Math.min(bezel, hw, hh));

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const px = x + 0.5 - hw;
      const py = y + 0.5 - hh;
      const qx = Math.abs(px) - (hw - r);
      const qy = Math.abs(py) - (hh - r);
      const ox = Math.max(qx, 0);
      const oy = Math.max(qy, 0);
      const length = Math.hypot(ox, oy);
      const distance = length + Math.min(Math.max(qx, qy), 0) - r;
      const t = distance > 1 ? 0 : Math.max(0, 1 - Math.max(0, -distance) / rim);
      const strength = Math.pow(t * t * (3 - 2 * t), 1.6);
      const nx = (length ? ox / length : qx >= qy ? 1 : 0) * Math.sign(px);
      const ny = (length ? oy / length : qy > qx ? 1 : 0) * Math.sign(py);
      const i = (y * width + x) * 4;
      pixels[i] = 128 - nx * strength * 127;
      pixels[i + 1] = 128 - ny * strength * 127;
      pixels[i + 2] = 128;
      pixels[i + 3] = 255;
    }
  }
  return pixels;
}
