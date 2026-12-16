import { LEVEL_NAMES } from "./constants";

export function calculateLevel(packetsCollected: number): number {
  return Math.min(LEVEL_NAMES.length, Math.floor(packetsCollected / 5) + 1);
}

export function getLevelName(level: number): string {
  const idx = Math.max(0, Math.min(LEVEL_NAMES.length - 1, level - 1));
  return LEVEL_NAMES[idx];
}
