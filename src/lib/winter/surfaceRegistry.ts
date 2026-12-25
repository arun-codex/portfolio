import { createSurfaceState, resizeSurfaceState } from "./accumulation";
import { BOTTOM_SURFACE_ID, WINTER_CONFIG } from "./config";
import type { SnowSurfaceRect, SnowSurfaceState } from "./types";

interface TrackedElement {
  id: string;
  el: HTMLElement;
  borderRadius: number;
}

/**
 * Tracks explicit [data-snow-surface] elements without thrashing layout or querying the full DOM every frame.
 */
export class SnowSurfaceRegistry {
  private elements: TrackedElement[] = [];
  private rects: SnowSurfaceRect[] = [];
  private states = new Map<string, SnowSurfaceState>();
  private rng: () => number;
  private observer: MutationObserver | null = null;
  private dirtyDom = true;

  constructor(rng: () => number = Math.random) {
    this.rng = rng;
  }

  start(): void {
    this.scanDom();
    if (typeof MutationObserver !== "undefined" && typeof document !== "undefined") {
      this.observer = new MutationObserver(() => {
        this.dirtyDom = true;
      });
      this.observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["data-snow-surface", "data-snow-id"],
      });
    }
  }

  stop(): void {
    this.observer?.disconnect();
    this.observer = null;
    this.elements = [];
    this.rects = [];
  }

  clearAllState(): void {
    this.states.clear();
    this.rects = [];
  }

  markDomDirty(): void {
    this.dirtyDom = true;
  }

  private scanDom(): void {
    if (typeof document === "undefined") return;
    this.dirtyDom = false;
    const nodes = document.querySelectorAll<HTMLElement>("[data-snow-surface]");
    const next: TrackedElement[] = [];
    nodes.forEach((el, idx) => {
      const id = el.getAttribute("data-snow-id") || `snow-surface-${idx}`;
      const cs = getComputedStyle(el);
      const radius = parseFloat(cs.borderTopLeftRadius) || 12;
      next.push({ id, el, borderRadius: Math.min(24, Math.max(0, radius)) });
    });
    this.elements = next;
  }

  /**
   * Batches DOM bounding-box reads once per frame (or on scroll/resize) and keeps
   * height-map state keyed by stable data-snow-id across scrolling and reflows.
   */
  update(viewportWidth: number, viewportHeight: number, isMobile: boolean): {
    rects: SnowSurfaceRect[];
    states: Map<string, SnowSurfaceState>;
  } {
    if (this.dirtyDom) {
      this.scanDom();
    }

    const maxCardDepth = isMobile
      ? WINTER_CONFIG.maxCardDepthMobile
      : WINTER_CONFIG.maxCardDepthDesktop;
    const maxBottomDepth = isMobile
      ? WINTER_CONFIG.maxBottomDepthMobile
      : WINTER_CONFIG.maxBottomDepthDesktop;

    // Ensure bottom snowbank state exists & matches viewport width
    const existingBottom = this.states.get(BOTTOM_SURFACE_ID);
    if (!existingBottom) {
      this.states.set(
        BOTTOM_SURFACE_ID,
        createSurfaceState(BOTTOM_SURFACE_ID, viewportWidth, maxBottomDepth, true, 0, this.rng)
      );
    } else {
      resizeSurfaceState(existingBottom, viewportWidth, maxBottomDepth, 0);
    }

    const nextRects: SnowSurfaceRect[] = [];
    for (const item of this.elements) {
      if (!item.el.isConnected) continue;
      const r = item.el.getBoundingClientRect();
      if (r.width < 48 || r.height < 24) continue;

      const visible =
        r.bottom > -24 &&
        r.top < viewportHeight + 60 &&
        r.right > 0 &&
        r.left < viewportWidth;

      const existing = this.states.get(item.id);
      if (!existing) {
        this.states.set(
          item.id,
          createSurfaceState(item.id, r.width, maxCardDepth, false, item.borderRadius, this.rng)
        );
      } else if (Math.abs(existing.width - r.width) > 2 || existing.maxDepth !== maxCardDepth) {
        resizeSurfaceState(existing, r.width, maxCardDepth, item.borderRadius);
      }

      nextRects.push({
        id: item.id,
        left: r.left,
        top: r.top,
        right: r.right,
        bottom: r.bottom,
        width: r.width,
        height: r.height,
        borderRadius: item.borderRadius,
        isBottomBank: false,
        visible,
      });
    }

    this.rects = nextRects;
    return { rects: this.rects, states: this.states };
  }

  getRects(): readonly SnowSurfaceRect[] {
    return this.rects;
  }

  getStates(): Map<string, SnowSurfaceState> {
    return this.states;
  }
}
