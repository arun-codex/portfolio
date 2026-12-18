import { GRID_SIZE } from "./constants";
import type { GameMode, Point } from "./types";

export function isOutOfBounds(_point: Point, _mode: GameMode): boolean {
  return false;
}

export function hitsSelf(head: Point, body: Point[]): boolean {
  return body.some((segment) => segment.x === head.x && segment.y === head.y);
}

export function hitsFirewall(head: Point, firewalls: Point[]): boolean {
  return firewalls.some((fw) => fw.x === head.x && fw.y === head.y);
}
