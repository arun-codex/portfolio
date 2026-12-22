export type ViewportTier = "desktop" | "laptop" | "tablet" | "mobile";

export type AdaptiveQualityLevel = "high" | "medium" | "low" | "static";

export function getViewportTier(width: number): ViewportTier {
  if (width >= 1280) return "desktop";
  if (width >= 1024) return "laptop";
  if (width >= 768) return "tablet";
  return "mobile";
}

export function isLowPowerDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = typeof nav.hardwareConcurrency === "number" ? nav.hardwareConcurrency : 4;
  const mem = typeof nav.deviceMemory === "number" ? nav.deviceMemory : 8;
  return cores <= 2 || mem <= 2;
}

let cachedWebGLSupport: boolean | null = null;

export function detectWebGLSupport(): boolean {
  if (typeof window === "undefined") return false;
  if (cachedWebGLSupport !== null) return cachedWebGLSupport;
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("experimental-webgl");
    if (!gl) {
      cachedWebGLSupport = false;
      return false;
    }
    const ext = (gl as WebGLRenderingContext).getExtension("WEBGL_lose_context");
    if (ext) ext.loseContext();
    cachedWebGLSupport = true;
    return true;
  } catch {
    cachedWebGLSupport = false;
    return false;
  }
}

export function resetWebGLSupportCache(): void {
  cachedWebGLSupport = null;
}

const QUALITY_ORDER: readonly AdaptiveQualityLevel[] = ["high", "medium", "low"];

/**
 * Sustained FPS quality controller with hysteresis so quality never flickers.
 */
export class AdaptiveQualityController {
  private level: AdaptiveQualityLevel;
  private frameTimes: number[] = [];
  private elapsedSinceEval = 0;
  private lowStreak = 0;
  private highStreak = 0;

  constructor(initialLevel: AdaptiveQualityLevel) {
    this.level = initialLevel;
  }

  getLevel(): AdaptiveQualityLevel {
    return this.level;
  }

  setLevel(level: AdaptiveQualityLevel): void {
    this.level = level;
    this.lowStreak = 0;
    this.highStreak = 0;
    this.frameTimes = [];
    this.elapsedSinceEval = 0;
  }

  /**
   * Records frame delta (seconds). Returns new quality level if changed, else null.
   */
  sample(dtSeconds: number): AdaptiveQualityLevel | null {
    if (this.level === "static" || dtSeconds <= 0 || dtSeconds > 0.25) return null;

    this.frameTimes.push(dtSeconds);
    this.elapsedSinceEval += dtSeconds;

    if (this.elapsedSinceEval < 1.5 || this.frameTimes.length < 20) {
      return null;
    }

    const avgDt =
      this.frameTimes.reduce((acc, v) => acc + v, 0) / this.frameTimes.length;
    const avgFps = 1 / avgDt;

    this.frameTimes = [];
    this.elapsedSinceEval = 0;

    const currentIdx = QUALITY_ORDER.indexOf(this.level);
    if (currentIdx === -1) return null;

    if (avgFps < 28) {
      this.lowStreak += 1;
      this.highStreak = 0;
      if (this.lowStreak >= 2 && currentIdx < QUALITY_ORDER.length - 1) {
        this.level = QUALITY_ORDER[currentIdx + 1];
        this.lowStreak = 0;
        return this.level;
      }
    } else if (avgFps > 54) {
      this.highStreak += 1;
      this.lowStreak = 0;
      if (this.highStreak >= 3 && currentIdx > 0) {
        this.level = QUALITY_ORDER[currentIdx - 1];
        this.highStreak = 0;
        return this.level;
      }
    } else {
      this.lowStreak = 0;
      this.highStreak = 0;
    }

    return null;
  }
}
