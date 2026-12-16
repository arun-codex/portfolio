import { RELAYS, relayPosition, type RelayState } from "./duskline-relay";

export const SCENE_WIDTH = 640;
export const SCENE_HEIGHT = 400;

/** Original procedural illustration; no maps, images or code from the reference game. */
export function paintDuskline(ctx: CanvasRenderingContext2D) {
  const sky = ctx.createLinearGradient(0, 0, 0, 400);
  sky.addColorStop(0, "#332c55");
  sky.addColorStop(.52, "#b45d66");
  sky.addColorStop(.82, "#e8a16e");
  sky.addColorStop(1, "#f6c994");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 640, 400);
  const glow = ctx.createRadialGradient(455, 165, 12, 455, 165, 148);
  glow.addColorStop(0, "#ffe5b6cc");
  glow.addColorStop(1, "#ffd4a000");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 640, 400);
  ctx.fillStyle = "#ffdfae";
  ctx.beginPath(); ctx.arc(455, 165, 55, 0, Math.PI * 2); ctx.fill();

  // Simple offset cloud bands and distant geometric hills.
  ctx.fillStyle = "#efaa9c44";
  for (const [x, y, w] of [[20, 74, 142], [375, 42, 164], [232, 139, 100], [495, 217, 110]]) {
    ctx.beginPath(); ctx.ellipse(x + w / 2, y, w / 2, 5, -.04, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "#8f667b";
  ctx.beginPath(); ctx.moveTo(0, 268); ctx.lineTo(85, 227); ctx.lineTo(148, 254); ctx.lineTo(260, 222);
  ctx.lineTo(345, 257); ctx.lineTo(483, 232); ctx.lineTo(640, 260); ctx.lineTo(640, 400); ctx.lineTo(0, 400); ctx.closePath(); ctx.fill();

  const building = (x: number, y: number, w: number, color: string, side: string, detail = false) => {
    ctx.fillStyle = color; ctx.fillRect(x, y, w, 400 - y);
    ctx.fillStyle = side;
    ctx.beginPath(); ctx.moveTo(x + w, y); ctx.lineTo(x + w + 13, y + 9); ctx.lineTo(x + w + 13, 400); ctx.lineTo(x + w, 400); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f8be8b70";
    ctx.fillRect(x, y, w, 2);
    if (!detail) return;
    for (let row = y + 18; row < 381; row += 19) {
      for (let col = x + 10; col < x + w - 8; col += 14) {
        ctx.fillStyle = ((Math.round(row / 19) + Math.round(col / 14)) % 5 === 0) ? "#ffc68ca0" : "#e3a69b24";
        ctx.fillRect(col, row, 5, 8);
      }
    }
  };
  for (let i = 0; i < 19; i++) {
    building(i * 36 - 13, 238 + (((i * 74 + 19) % 93) - 43), 25 + (i % 3) * 5, "#72536a", "#65465f");
  }
  for (let i = 0; i < 12; i++) {
    building(i * 59 - 14, 268 + ((i * 53) % 75), 44, "#46364e", "#392a45", true);
  }
  RELAYS.forEach((relay, i) => {
    const width = i === 1 ? 72 : 58;
    building(relay.x - width / 2, relay.y + 21, width, "#3a304b", "#29233c", true);
    ctx.fillStyle = "#59435c"; ctx.fillRect(relay.x - 15, relay.y + 11, 30, 10);
    ctx.strokeStyle = "#f7c9a3"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(relay.x, relay.y + 20); ctx.lineTo(relay.x, relay.y); ctx.stroke();
  });
  // Foreground roofs frame the scene and deepen the silhouette.
  building(-20, 328, 90, "#23223a", "#1b1b30", true);
  building(558, 310, 92, "#23223a", "#1b1b30", true);
  ctx.fillStyle = "#151827";
  ctx.fillRect(0, 381, 640, 19);
}

export function paintSignal(ctx: CanvasRenderingContext2D, state: RelayState) {
  for (const anchor of RELAYS) {
    ctx.beginPath(); ctx.arc(anchor.x, anchor.y, 5, 0, 2 * Math.PI); ctx.fillStyle = "#ffd594"; ctx.fill();
    ctx.beginPath(); ctx.arc(anchor.x, anchor.y, 10, 0, 2 * Math.PI);
    ctx.strokeStyle = "#ffe5b977"; ctx.lineWidth = 1; ctx.stroke();
  }
  const { x, y } = relayPosition(state);
  ctx.strokeStyle = "#fff0cf"; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(state.anchorX, state.anchorY); ctx.lineTo(x, y); ctx.stroke();
  ctx.save();
  ctx.translate(x, y); ctx.rotate(-state.angle * .35);
  ctx.shadowColor = "#ffbc72"; ctx.shadowBlur = 15;
  ctx.fillStyle = "#ffda9e";
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(9, 0); ctx.lineTo(0, 10); ctx.lineTo(-9, 0); ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "#35283e"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-3, 0); ctx.lineTo(0, 3); ctx.lineTo(4, -3); ctx.stroke();
  ctx.restore();
}
