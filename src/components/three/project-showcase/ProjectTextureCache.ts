import * as THREE from "three";
import { LAPTOP_COLORS } from "./constants";

export interface CachedScreenTexture {
  texture: THREE.CanvasTexture;
  isPlaceholder: boolean;
}

function drawPlaceholder(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  title: string
): void {
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, "#101622");
  grad.addColorStop(1, "#080B10");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "rgba(139, 92, 246, 0.35)";
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 28, w - 56, h - 56);

  ctx.fillStyle = LAPTOP_COLORS.accentCyan;
  ctx.font = `600 ${Math.round(w * 0.022)}px "JetBrains Mono", monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("ARUNX // PROJECT PREVIEW", w / 2, h * 0.42);

  ctx.fillStyle = LAPTOP_COLORS.textLight;
  ctx.font = `700 ${Math.round(w * 0.045)}px "Space Grotesk", "Inter", sans-serif`;
  ctx.fillText(title, w / 2, h * 0.52);
}

function drawContainedImage(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  img: HTMLImageElement
): void {
  ctx.fillStyle = LAPTOP_COLORS.bezel;
  ctx.fillRect(0, 0, w, h);

  const pad = Math.round(Math.min(w, h) * 0.015);
  const availW = w - pad * 2;
  const availH = h - pad * 2;
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = availW / Math.max(1, availH);

  let drawW = availW;
  let drawH = availH;
  if (imgRatio > boxRatio) {
    drawH = availW / imgRatio;
  } else {
    drawW = availH * imgRatio;
  }
  const drawX = (w - drawW) / 2;
  const drawY = (h - drawH) / 2;

  ctx.drawImage(img, drawX, drawY, drawW, drawH);
}

/**
 * Bounded LRU texture cache (max 3 entries: current + adjacent neighbors)
 * so project screenshots stay sharp without bloating GPU memory.
 */
export class ProjectTextureCache {
  private readonly maxEntries: number;
  private readonly canvasW: number;
  private readonly canvasH: number;
  private readonly maxAnisotropy: number;
  private readonly cache = new Map<string, CachedScreenTexture>();
  private readonly order: string[] = [];

  constructor(
    canvasW: number,
    canvasH: number,
    maxAnisotropy: number,
    maxEntries = 3
  ) {
    this.canvasW = canvasW;
    this.canvasH = canvasH;
    this.maxAnisotropy = maxAnisotropy;
    this.maxEntries = Math.max(2, maxEntries);
  }

  getCached(key: string): CachedScreenTexture | undefined {
    const entry = this.cache.get(key);
    if (entry) {
      this.touch(key);
    }
    return entry;
  }

  private touch(key: string): void {
    const idx = this.order.indexOf(key);
    if (idx !== -1) this.order.splice(idx, 1);
    this.order.push(key);
  }

  private store(key: string, entry: CachedScreenTexture): void {
    const existing = this.cache.get(key);
    if (existing && existing !== entry) {
      existing.texture.dispose();
    }
    this.cache.set(key, entry);
    this.touch(key);

    while (this.order.length > this.maxEntries) {
      const oldest = this.order.shift();
      if (oldest !== undefined && oldest !== key) {
        const victim = this.cache.get(oldest);
        if (victim) {
          victim.texture.dispose();
          this.cache.delete(oldest);
        }
      }
    }
  }

  async load(imageUrl: string, title: string): Promise<CachedScreenTexture> {
    const cached = this.getCached(imageUrl);
    if (cached && !cached.isPlaceholder) {
      return cached;
    }

    const canvas = document.createElement("canvas");
    canvas.width = this.canvasW;
    canvas.height = this.canvasH;
    const ctx = canvas.getContext("2d");

    let loadedImg: HTMLImageElement | null = null;
    if (typeof Image !== "undefined" && imageUrl) {
      loadedImg = await new Promise<HTMLImageElement | null>((resolve) => {
        const img = new Image();
        const timer = setTimeout(() => resolve(null), 6000);
        img.crossOrigin = "anonymous";
        img.onload = () => {
          clearTimeout(timer);
          resolve(img);
        };
        img.onerror = () => {
          clearTimeout(timer);
          resolve(null);
        };
        img.src = imageUrl;
      });
    }

    const isPlaceholder = !loadedImg || loadedImg.naturalWidth <= 0;
    if (ctx) {
      if (!isPlaceholder && loadedImg) {
        drawContainedImage(ctx, this.canvasW, this.canvasH, loadedImg);
      } else {
        drawPlaceholder(ctx, this.canvasW, this.canvasH, title);
      }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = Math.min(8, this.maxAnisotropy);
    texture.needsUpdate = true;

    const entry = { texture, isPlaceholder };
    this.store(imageUrl, entry);
    return entry;
  }

  dispose(): void {
    for (const entry of this.cache.values()) {
      entry.texture.dispose();
    }
    this.cache.clear();
    this.order.length = 0;
  }
}
