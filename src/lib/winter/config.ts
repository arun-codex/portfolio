import type { WinterPalette, WinterThemeId } from "./types";

export const WINTER_MODE_STORAGE_KEY = "winter-mode";
export const WINTER_MODE_EVENT = "winter-mode-change";
export const BOTTOM_SURFACE_ID = "__winter_bottom_bank__";

export const WINTER_CONFIG = {
  columnWidth: 4,
  initialCardDepthMin: 2.8,
  initialCardDepthMax: 5.4,
  initialBottomDepthMin: 18,
  initialBottomDepthMax: 30,
  maxCardDepthDesktop: 24,
  maxCardDepthMobile: 16,
  maxBottomDepthDesktop: 48,
  maxBottomDepthMobile: 32,

  minBallRadius: 6,
  minBallRadiusMobile: 5.5,
  maxBallRadiusDesktop: 30,
  maxBallRadiusMobile: 24,
  massPerRadiusSq: 0.42, // mass = radius^2 * 0.42 → r=10 ≈ 42 mass, r=20 ≈ 168 mass, r=28 ≈ 329 mass
  collectRateMultiplier: 1.65, // generous responsive feel so visitors build snowmen fast
  flakeMassBonus: 2.2,

  gravity: 880, // px/s^2
  airDrag: 0.992,
  snowRestitution: 0.12, // soft snow barely bounces
  snowFriction: 0.78,
  maxReleaseSpeed: 980,
  throwImpactLow: 170,
  throwImpactMedium: 360,
  throwImpactHigh: 560,

  cursorWindRadius: 82,
  cursorWindStrength: 160,
  doubleClickMs: 360,
  touchBallOffsetY: 28, // lifts held snowball above finger for visibility on touch screens

  meltDurationMs: 600,
  maxSnowballsDesktop: 28,
  maxSnowballsMobile: 16,
  maxSnowmenDesktop: 8,
  maxSnowmenMobile: 5,
  maxPowderParticles: 160,
  maxSnowChunks: 64,

  scarfColors: [
    "#3E7B7F", // muted teal
    "#7F3F52", // soft burgundy
    "#4F7D9E", // icy blue
    "#6F6198", // muted lavender
    "#3F6B57", // deep neutral green
  ] as readonly string[],
} as const;

export function parseStoredWinterMode(raw: string | null | undefined): boolean {
  if (raw === "true") return true;
  if (raw === "false") return false;
  return false; // First-time visitors always start with Winter Mode OFF
}

export function readStoredWinterMode(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return parseStoredWinterMode(window.localStorage.getItem(WINTER_MODE_STORAGE_KEY));
  } catch {
    return false;
  }
}

export function writeStoredWinterMode(enabled: boolean): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(WINTER_MODE_STORAGE_KEY, String(enabled));
    return true;
  } catch {
    return false;
  }
}

export function getActiveWinterThemeId(): WinterThemeId {
  if (typeof document === "undefined") return "dark";
  const cl = document.documentElement.classList;
  if (cl.contains("light")) return "light";
  if (cl.contains("cyberpunk")) return "cyberpunk";
  if (cl.contains("terminal")) return "terminal";
  if (cl.contains("colobus")) return "colobus";
  if (cl.contains("liquid-glass")) return "liquid-glass";
  return "dark";
}

export function getWinterPalette(theme: WinterThemeId): WinterPalette {
  if (theme === "light") {
    return {
      flakeCore: "rgba(148, 179, 210, 0.85)",
      flakeAlt: "rgba(100, 138, 178, 0.65)",
      snowHighlight: "rgba(255, 255, 255, 0.98)",
      snowBody: "rgba(232, 241, 250, 0.96)",
      snowShadow: "rgba(165, 190, 216, 0.92)",
      snowOutline: "rgba(120, 152, 186, 0.55)",
      ballHighlight: "#FFFFFF",
      ballMid: "#E6EFF8",
      ballShadow: "#B6CBE0",
      ballOutline: "rgba(110, 142, 178, 0.58)",
      contactShadow: "rgba(51, 78, 108, 0.22)",
      frostRim: "rgba(148, 184, 218, 0.48)",
      isLight: true,
    };
  }

  if (theme === "liquid-glass") {
    return {
      flakeCore: "rgba(241, 248, 255, 0.88)",
      flakeAlt: "rgba(196, 220, 244, 0.65)",
      snowHighlight: "rgba(255, 255, 255, 0.95)",
      snowBody: "rgba(226, 238, 250, 0.9)",
      snowShadow: "rgba(166, 194, 224, 0.84)",
      snowOutline: "rgba(166, 198, 232, 0.34)",
      ballHighlight: "#FFFFFF",
      ballMid: "#E4EFFA",
      ballShadow: "#B2C8E0",
      ballOutline: "rgba(148, 184, 220, 0.42)",
      contactShadow: "rgba(15, 23, 42, 0.24)",
      frostRim: "rgba(214, 232, 250, 0.4)",
      isLight: false,
    };
  }

  if (theme === "cyberpunk") {
    return {
      flakeCore: "rgba(235, 242, 250, 0.78)",
      flakeAlt: "rgba(190, 204, 218, 0.58)",
      snowHighlight: "rgba(244, 248, 252, 0.92)",
      snowBody: "rgba(218, 226, 236, 0.9)",
      snowShadow: "rgba(148, 162, 180, 0.86)",
      snowOutline: "rgba(148, 163, 184, 0.28)",
      ballHighlight: "#F8FAFC",
      ballMid: "#DCE3EC",
      ballShadow: "#9BA7B8",
      ballOutline: "rgba(148, 163, 184, 0.34)",
      contactShadow: "rgba(0, 0, 0, 0.48)",
      frostRim: "rgba(203, 213, 225, 0.26)",
      isLight: false,
    };
  }

  // Arun Dark, Colobus Curio, and Terminal dark default
  return {
    flakeCore: "rgba(248, 250, 252, 0.86)",
    flakeAlt: "rgba(203, 222, 244, 0.65)",
    snowHighlight: "rgba(255, 255, 255, 0.96)",
    snowBody: "rgba(231, 240, 250, 0.93)",
    snowShadow: "rgba(162, 187, 214, 0.86)",
    snowOutline: "rgba(148, 178, 212, 0.26)",
    ballHighlight: "#FFFFFF",
    ballMid: "#E6EEF8",
    ballShadow: "#ADC2DA",
    ballOutline: "rgba(148, 178, 212, 0.3)",
    contactShadow: "rgba(4, 9, 18, 0.42)",
    frostRim: "rgba(186, 218, 248, 0.32)",
    isLight: false,
  };
}

/** Simple deterministic PRNG (Mulberry32) so unit tests stay reproducible. */
export function createRng(seed = 20261225): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
