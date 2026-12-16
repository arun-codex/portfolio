import { GRID_SIZE } from "./constants";
import type { GameMode, Point } from "./types";

export function isOutOfBounds(point: Point, mode: GameMode): boolean {
  if (mode === "endless") return false;
  return point.x < 0 || point.x >= GRID_SIZE || point.y < 0 || point.y >= GRID_SIZE;
}

export function hitsSelf(head: Point, body: Point[]): boolean {
  return body.some((segment) => segment.x === head.x && segment.y === head.y);
}

export function hitsFirewall(head: Point, firewalls: Point[]): boolean {
  return firewalls.some((fw) => fw.x === head.x && fw.y === head.y);
}
