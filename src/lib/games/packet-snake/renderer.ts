import { GRID_SIZE, POWERUP_LABELS } from "./constants";
import type { GameState, Particle } from "./types";

const PACKET_COLORS: Record<string, string> = {
  regular: "#00ff88",
  encrypted: "#22d3ee",
  critical: "#facc15",
  corrupted: "#ef4444",
  recovery: "#3b82f6",
};

const PACKET_GLYPHS: Record<string, string> = {
  regular: "●",
  encrypted: "◆",
  critical: "★",
  corrupted: "✕",
  recovery: "+",
};

export function renderGameBoard(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: GameState,
  particles: Particle[],
  showGrid: boolean,
  timeMs: number
): void {
  const cell = width / GRID_SIZE;

  // Background
  ctx.fillStyle = "#050807";
  ctx.fillRect(0, 0, width, height);

  // Subtle grid
  if (showGrid) {
    ctx.strokeStyle = "rgba(0, 255, 136, 0.07)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= GRID_SIZE; i++) {
      const pos = Math.floor(i * cell) + 0.5;
      ctx.beginPath();
      ctx.moveTo(pos, 0);
      ctx.lineTo(pos, height);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, pos);
      ctx.lineTo(width, pos);
      ctx.stroke();
    }
  }

  // Firewalls (distinct X-box obstacles)
  for (const fw of state.firewalls) {
    const px = fw.x * cell + 2;
    const py = fw.y * cell + 2;
    const size = cell - 4;
    ctx.fillStyle = "rgba(239, 68, 68, 0.25)";
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 1.5;
    ctx.fillRect(px, py, size, size);
    ctx.strokeRect(px, py, size, size);

    ctx.beginPath();
    ctx.moveTo(px + 3, py + 3);
    ctx.lineTo(px + size - 3, py + size - 3);
    ctx.moveTo(px + size - 3, py + 3);
    ctx.lineTo(px + 3, py + size - 3);
    ctx.stroke();
  }

  // Packets
  const pulse = 1 + Math.sin(timeMs * 0.006) * 0.08;
  for (const pkt of state.packets) {
    const cx = pkt.x * cell + cell / 2;
    const cy = pkt.y * cell + cell / 2;
    const color = PACKET_COLORS[pkt.type] ?? "#00ff88";

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = color;
    ctx.font = `bold ${Math.max(10, Math.floor(cell * 0.65))}px monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(PACKET_GLYPHS[pkt.type] ?? "●", 0, 1);
    ctx.restore();
  }

  // Power-up items
  for (const pu of state.powerUpItems) {
    const cx = pu.x * cell + cell / 2;
    const cy = pu.y * cell + cell / 2;
    ctx.fillStyle = "rgba(34, 211, 238, 0.2)";
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = `${Math.max(11, Math.floor(cell * 0.6))}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(POWERUP_LABELS[pu.type].icon, cx, cy + 1);
  }

  // Snake
  const hasGhost = state.activePowerUps.some((p) => p.type === "ghost");
  state.snake.forEach((seg, idx) => {
    const isHead = idx === 0;
    const px = seg.x * cell + 1.5;
    const py = seg.y * cell + 1.5;
    const size = cell - 3;

    if (isHead) {
      ctx.fillStyle = state.shieldActive ? "#38bdf8" : "#00ff88";
    } else {
      const alpha = Math.max(0.35, 1 - idx * 0.025);
      ctx.fillStyle = hasGhost
        ? `rgba(167, 139, 250, ${alpha})`
        : `rgba(0, 255, 136, ${alpha})`;
    }

    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(px, py, size, size, isHead ? 5 : 3);
    } else {
      ctx.rect(px, py, size, size);
    }
    ctx.fill();
  });

  // Particles
  for (const pt of particles) {
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.globalAlpha = alpha;
    ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
}
