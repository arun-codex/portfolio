import { describe, expect, it, vi } from "vitest";
import {
  clamp,
  getInitialShowcaseQuality,
  LAPTOP_DIMENSIONS,
  LAPTOP_LIMITS,
  SHOWCASE_QUALITY_PRESETS,
} from "@/components/three/project-showcase/constants";
import { ProjectTextureCache } from "@/components/three/project-showcase/ProjectTextureCache";
import {
  emitProjectShowcaseEvent,
  subscribeProjectShowcaseEvents,
} from "@/components/three/shared/interactionEvents";
import { projects, projectCategories } from "@/data/projects";

describe("Phase 4: Project Showcase configuration & data integrity", () => {
  it("preserves all real portfolio projects and valid local image paths", () => {
    expect(projects.length).toBeGreaterThanOrEqual(4);
    expect(projectCategories).toEqual(["All", "Security", "Web", "Programming", "AI"]);
    for (const p of projects) {
      expect(p.id.length).toBeGreaterThan(0);
      expect(p.title.length).toBeGreaterThan(0);
      expect(p.image.startsWith("/images/projects/")).toBe(true);
    }
  });

  it("keeps realistic 16:10 laptop dimensions and safe rotation limits", () => {
    const ratio = LAPTOP_DIMENSIONS.lidWidth / LAPTOP_DIMENSIONS.lidHeight;
    expect(ratio).toBeCloseTo(16 / 10, 0);
    expect(LAPTOP_DIMENSIONS.openAngleDeg).toBeGreaterThanOrEqual(105);
    expect(LAPTOP_DIMENSIONS.openAngleDeg).toBeLessThanOrEqual(115);

    expect(LAPTOP_LIMITS.maxYawRad).toBeLessThan(Math.PI / 3);
    expect(LAPTOP_LIMITS.maxPitchRad).toBeLessThan(Math.PI / 4);
    expect(clamp(10, -1, 1)).toBe(1);
    expect(clamp(-10, -1, 1)).toBe(-1);
  });

  it("selects appropriate initial quality per tier, power, and reduced motion", () => {
    expect(getInitialShowcaseQuality("desktop", true, false, true)).toBe("static");
    expect(getInitialShowcaseQuality("desktop", false, false, false)).toBe("static");
    expect(getInitialShowcaseQuality("mobile", false, false, true)).toBe("low");
    expect(getInitialShowcaseQuality("tablet", false, false, true)).toBe("medium");
    expect(getInitialShowcaseQuality("desktop", false, false, true)).toBe("high");
    expect(SHOWCASE_QUALITY_PRESETS.high.screenCanvasWidth).toBeGreaterThan(
      SHOWCASE_QUALITY_PRESETS.low.screenCanvasWidth
    );
  });
});

describe("Phase 4: ProjectTextureCache & event bridge", () => {
  it("handles missing images gracefully and enforces bounded LRU cache eviction", async () => {
    const origImage = globalThis.Image;
    class FailingImage {
      crossOrigin = "";
      naturalWidth = 0;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_val: string) {
        queueMicrotask(() => this.onerror?.());
      }
    }
    globalThis.Image = FailingImage as unknown as typeof Image;

    try {
      const cache = new ProjectTextureCache(256, 160, 4, 2);
      const e1 = await cache.load("", "Project One");
      const e2 = await cache.load("", "Project Two");
      expect(e1.isPlaceholder).toBe(true);
      expect(e2.isPlaceholder).toBe(true);

      // Loading 2 more distinct keys evicts oldest entry ("")
      const e3 = await cache.load("/missing-a.png", "Missing A");
      const e4 = await cache.load("/missing-b.png", "Missing B");
      expect(e3.isPlaceholder).toBe(true);
      expect(e4.isPlaceholder).toBe(true);
      expect(cache.getCached("")).toBeUndefined();

      cache.dispose();
      expect(cache.getCached("/missing-b.png")).toBeUndefined();
    } finally {
      globalThis.Image = origImage;
    }
  });

  it("emits and unsubscribes decoupled Project Showcase network events", () => {
    const handler = vi.fn();
    const unsub = subscribeProjectShowcaseEvents(handler);
    emitProjectShowcaseEvent("laptop-open", { screenX: 400, screenY: 500 });
    emitProjectShowcaseEvent("project-change", { screenX: 400, screenY: 500 });
    emitProjectShowcaseEvent("preview-open");
    emitProjectShowcaseEvent("preview-close");
    expect(handler).toHaveBeenCalledTimes(4);

    unsub();
    emitProjectShowcaseEvent("project-change");
    expect(handler).toHaveBeenCalledTimes(4);
  });
});
