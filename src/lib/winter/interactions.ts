import { sampleSnowDepth } from "./accumulation";
import { BOTTOM_SURFACE_ID } from "./config";
import { getSnowmanBalls } from "./snowman";
import type { SnowSurfaceRect, SnowSurfaceState, Snowball, Snowman } from "./types";

const INTERACTIVE_SELECTOR = [
  "a",
  "button",
  "input",
  "textarea",
  "select",
  "option",
  "label",
  "summary",
  "[role='button']",
  "[role='link']",
  "[role='dialog']",
  "[role='menuitem']",
  "[contenteditable='true']",
  "header",
  "nav",
  "[data-cyber-id-card]",
  "[data-project-showcase]",
  "[data-skills-explorer]",
  "[data-three-d-mode-button]",
  "[data-ask-arun]",
  "[data-arun-terminal]",
  "iframe",
  ".xterm",
].join(",");

export function isInteractiveDomTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest(INTERACTIVE_SELECTOR));
}

export function isModalOrTerminalOpen(): boolean {
  if (typeof document === "undefined") return false;
  if (document.documentElement.dataset.arunTerminal === "true") return true;
  if (document.documentElement.classList.contains("terminal")) return true;
  const openDialog = document.querySelector("[role='dialog']");
  if (openDialog) return true;
  return false;
}

export interface SnowHitResult {
  kind: "snowman-head" | "snowman-move" | "snowball" | "collect" | "none";
  snowmanId?: string;
  ballId?: string;
  surfaceId?: string;
  localX?: number;
}

export function hitTestSnowScene(
  x: number,
  y: number,
  isTouch: boolean,
  snowmen: readonly Snowman[],
  balls: readonly Snowball[],
  rects: readonly SnowSurfaceRect[],
  surfaces: ReadonlyMap<string, SnowSurfaceState>,
  viewportHeight: number
): SnowHitResult {
  const pad = isTouch ? 12 : 6;

  // 1. Check snowmen top-down (so dragging the head cleanly detaches it before body drag)
  for (let i = snowmen.length - 1; i >= 0; i--) {
    const man = snowmen[i];
    const stack = getSnowmanBalls(man, balls);
    if (stack.length < 2) continue;

    const head = stack[stack.length - 1];
    if (Math.hypot(x - head.x, y - head.y) <= head.radius + pad) {
      return { kind: "snowman-head", snowmanId: man.id, ballId: head.id };
    }

    for (let j = stack.length - 2; j >= 0; j--) {
      const body = stack[j];
      if (Math.hypot(x - body.x, y - body.y) <= body.radius + pad) {
        return { kind: "snowman-move", snowmanId: man.id, ballId: body.id };
      }
    }
  }

  // 2. Check loose snowballs
  for (let i = balls.length - 1; i >= 0; i--) {
    const b = balls[i];
    if (b.snowmanId !== null) continue;
    if (Math.hypot(x - b.x, y - b.y) <= b.radius + pad) {
      return { kind: "snowball", ballId: b.id };
    }
  }

  // 3. Check accumulated snow along eligible DOM card top rims
  const rimPadAbove = isTouch ? 24 : 18;
  const rimPadBelow = isTouch ? 20 : 12;
  for (const rect of rects) {
    if (!rect.visible || rect.isBottomBank) continue;
    if (x < rect.left + 2 || x > rect.right - 2) continue;
    const state = surfaces.get(rect.id);
    if (!state) continue;
    const localX = x - rect.left;
    const depth = sampleSnowDepth(state, localX);
    if (depth < 0.8) continue;
    const snowTopY = rect.top - depth;
    if (y >= snowTopY - rimPadAbove && y <= rect.top + rimPadBelow) {
      return { kind: "collect", surfaceId: rect.id, localX };
    }
  }

  // 4. Check bottom accumulated snowbank
  const bottom = surfaces.get(BOTTOM_SURFACE_ID);
  if (bottom) {
    const bankDepth = sampleSnowDepth(bottom, x);
    if (bankDepth >= 1 && y >= viewportHeight - bankDepth - (isTouch ? 24 : 16)) {
      return { kind: "collect", surfaceId: BOTTOM_SURFACE_ID, localX: x };
    }
  }

  return { kind: "none" };
}
