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

export function getTerminalAppearanceNow(): "dark" | "light" {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.getAttribute("data-terminal-appearance") === "light"
    ? "light"
    : "dark";
}

export function getWinterPalette(
  theme: WinterThemeId,
  terminalAppearance: "dark" | "light" = getTerminalAppearanceNow()
): WinterPalette {
  if (theme === "light") {
    return {
      flakeCore: "rgba(118, 152, 188, 0.88)",
      flakeAlt: "rgba(86, 120, 158, 0.65)",
      snowHighlight: "rgba(255, 255, 255, 0.98)",
      snowBody: "rgba(226, 237, 248, 0.96)",
      snowShadow: "rgba(155, 182, 210, 0.92)",
      snowOutline: "rgba(100, 134, 170, 0.58)",
      ballHighlight: "#FFFFFF",
      ballMid: "#E6EFF8",
      ballShadow: "#B2C8DF",
      ballOutline: "rgba(96, 130, 168, 0.6)",
      contactShadow: "rgba(42, 66, 96, 0.24)",
      frostRim: "rgba(130, 168, 208, 0.52)",
      isLight: true,
    };
  }

  if (theme === "cyberpunk") {
    return {
      flakeCore: "rgba(235, 255, 238, 0.84)",
      flakeAlt: "rgba(69, 249, 154, 0.56)",
      snowHighlight: "rgba(240, 255, 244, 0.94)",
      snowBody: "rgba(206, 224, 212, 0.9)",
      snowShadow: "rgba(118, 152, 132, 0.86)",
      snowOutline: "rgba(0, 255, 0, 0.34)",
      ballHighlight: "#F4FFF7",
      ballMid: "#D4E8DA",
      ballShadow: "#86A893",
      ballOutline: "rgba(0, 255, 0, 0.38)",
      contactShadow: "rgba(0, 0, 0, 0.52)",
      frostRim: "rgba(69, 249, 154, 0.32)",
      isLight: false,
    };
  }

  if (theme === "colobus") {
    return {
      flakeCore: "rgba(255, 253, 244, 0.9)",
      flakeAlt: "rgba(212, 175, 55, 0.52)",
      snowHighlight: "rgba(255, 254, 248, 0.98)",
      snowBody: "rgba(239, 237, 222, 0.95)",
      snowShadow: "rgba(182, 180, 158, 0.88)",
      snowOutline: "rgba(0, 96, 74, 0.36)",
      ballHighlight: "#FFFEF8",
      ballMid: "#ECEAD6",
      ballShadow: "#C2C0A8",
      ballOutline: "rgba(0, 96, 74, 0.38)",
      contactShadow: "rgba(0, 60, 44, 0.2)",
      frostRim: "rgba(212, 175, 55, 0.36)",
      isLight: true,
    };
  }

  if (theme === "liquid-glass") {
    return {
      flakeCore: "rgba(248, 252, 255, 0.9)",
      flakeAlt: "rgba(200, 185, 168, 0.62)",
      snowHighlight: "rgba(255, 255, 255, 0.96)",
      snowBody: "rgba(236, 238, 244, 0.9)",
      snowShadow: "rgba(184, 178, 170, 0.82)",
      snowOutline: "rgba(139, 94, 60, 0.32)",
      ballHighlight: "#FFFFFF",
      ballMid: "#ECE9E4",
      ballShadow: "#C0B6A9",
      ballOutline: "rgba(139, 94, 60, 0.36)",
      contactShadow: "rgba(58, 42, 28, 0.22)",
      frostRim: "rgba(255, 248, 240, 0.5)",
      isLight: true,
    };
  }

  if (theme === "terminal") {
    if (terminalAppearance === "light") {
      return {
        flakeCore: "rgba(53, 99, 78, 0.78)",
        flakeAlt: "rgba(100, 134, 118, 0.55)",
        snowHighlight: "rgba(255, 255, 255, 0.98)",
        snowBody: "rgba(224, 236, 228, 0.94)",
        snowShadow: "rgba(150, 176, 160, 0.9)",
        snowOutline: "rgba(8, 99, 66, 0.44)",
        ballHighlight: "#FFFFFF",
        ballMid: "#E2ECE6",
        ballShadow: "#AEC4B6",
        ballOutline: "rgba(8, 99, 66, 0.48)",
        contactShadow: "rgba(23, 37, 29, 0.2)",
        frostRim: "rgba(8, 99, 66, 0.3)",
        isLight: true,
      };
    }
    return {
      flakeCore: "rgba(231, 244, 236, 0.86)",
      flakeAlt: "rgba(69, 249, 154, 0.62)",
      snowHighlight: "rgba(238, 250, 242, 0.95)",
      snowBody: "rgba(196, 220, 206, 0.9)",
      snowShadow: "rgba(110, 148, 126, 0.85)",
      snowOutline: "rgba(69, 249, 154, 0.36)",
      ballHighlight: "#EEFBF3",
      ballMid: "#CFE4D7",
      ballShadow: "#7FA68F",
      ballOutline: "rgba(69, 249, 154, 0.38)",
      contactShadow: "rgba(6, 10, 8, 0.52)",
      frostRim: "rgba(69, 249, 154, 0.32)",
      isLight: false,
    };
  }

  // Arun Dark — Midnight Frost
  return {
    flakeCore: "rgba(248, 250, 252, 0.88)",
    flakeAlt: "rgba(186, 212, 248, 0.68)",
    snowHighlight: "rgba(255, 255, 255, 0.96)",
    snowBody: "rgba(228, 238, 252, 0.93)",
    snowShadow: "rgba(156, 182, 216, 0.88)",
    snowOutline: "rgba(167, 139, 250, 0.26)",
    ballHighlight: "#FFFFFF",
    ballMid: "#E6EEF8",
    ballShadow: "#A8C0DC",
    ballOutline: "rgba(139, 92, 246, 0.28)",
    contactShadow: "rgba(4, 9, 18, 0.44)",
    frostRim: "rgba(167, 139, 250, 0.32)",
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
