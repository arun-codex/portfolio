// Original SVG implementation inspired by Stefan Kaltenegger's Magnetic Noisy Circle.
export const CURIO_REST_RADIUS = 15;
export const CURIO_HOVER_RADIUS = 37.5;

export function curioEase(current: number, target: number, deltaMs: number) {
  return current + (target - current) * (1 - 0.8 ** (Math.max(0, deltaMs) / (1000 / 60)));
}

/** Eight smoothly joined points; time-varying offsets stay bounded to four pixels. */
export function curioRing(radius: number, noise: number, timeMs: number) {
  const points = Array.from({ length: 8 }, (_, i) => {
    const angle = i * Math.PI / 4;
    const t = timeMs / 1200;
    const wobbleX = Math.sin(t + i * 2.31) * Math.cos(t * 0.65 + i * 1.37);
    const wobbleY = Math.cos(t * 0.87 + i * 1.89) * Math.sin(t * 0.73 + i * 2.17);
    return {
      x: 50 + Math.cos(angle) * radius + wobbleX * noise,
      y: 50 + Math.sin(angle) * radius + wobbleY * noise,
    };
  });
  const point = (i: number) => points[(i + points.length) % points.length];
  const pair = (x: number, y: number) => `${x.toFixed(2)} ${y.toFixed(2)}`;
  let path = `M ${pair(points[0].x, points[0].y)}`;
  for (let i = 0; i < points.length; i++) {
    const a = point(i - 1), b = point(i), c = point(i + 1), d = point(i + 2);
    path += ` C ${pair(b.x + (c.x - a.x) / 6, b.y + (c.y - a.y) / 6)} ${pair(c.x - (d.x - b.x) / 6, c.y - (d.y - b.y) / 6)} ${pair(c.x, c.y)}`;
  }
  return path + " Z";
}
