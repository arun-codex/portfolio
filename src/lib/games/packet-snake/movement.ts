import { GRID_SIZE } from "./constants";
import type { Direction, GameMode, Point } from "./types";

const OPPOSITE_DIRECTION: Record<Direction, Direction> = {
  UP: "DOWN",
  DOWN: "UP",
  LEFT: "RIGHT",
  RIGHT: "LEFT",
};

export function isValidDirectionChange(current: Direction, next: Direction): boolean {
  return OPPOSITE_DIRECTION[current] !== next;
}

export function getNextHead(head: Point, direction: Direction, _mode: GameMode): Point {
  void _mode;
  let { x, y } = head;
  if (direction === "UP") y -= 1;
  else if (direction === "DOWN") y += 1;
  else if (direction === "LEFT") x -= 1;
  else if (direction === "RIGHT") x += 1;

  // Wrap around board boundaries (infinite loop across walls)
  x = (x + GRID_SIZE) % GRID_SIZE;
  y = (y + GRID_SIZE) % GRID_SIZE;

  return { x, y };
}
