import type { PacketType } from "./types";

const BASE_POINTS: Record<PacketType, number> = {
  regular: 10,
  encrypted: 25,
  critical: 50,
  corrupted: -15,
  recovery: 15,
};

export function calculatePacketPoints(
  type: PacketType,
  level: number,
  multiplierActive: boolean
): number {
  const base = BASE_POINTS[type];
  if (base < 0) return base;
  const levelBonus = Math.floor((level - 1) * 2);
  const total = base + levelBonus;
  return multiplierActive ? total * 2 : total;
}
