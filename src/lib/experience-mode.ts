/**
 * experience-mode.ts — Pure persistence, validation, and scroll-anchor helpers
 * for the optional Phase 6.9 3D Mode experience.
 */

export const EXPERIENCE_MODE_STORAGE_KEY = "arunx-experience-mode-v1";

export type ExperienceMode = "classic" | "3d";

export type ExperienceTransitionState = "idle" | "enabling" | "disabling";

export const EXPERIENCE_TRANSITION_MS = {
  enabling: 1250,
  disabling: 600,
} as const;

export const SECTION_ANCHOR_IDS = [
  "home",
  "about",
  "skills",
  "projects",
  "certifications",
  "resume",
  "contact",
] as const;

export interface ScrollAnchor {
  id: string;
  offsetTop: number;
}

export function isValidExperienceMode(value: unknown): value is ExperienceMode {
  return value === "classic" || value === "3d";
}

export function parseStoredExperienceMode(raw: string | null | undefined): ExperienceMode {
  return isValidExperienceMode(raw) ? raw : "classic";
}

export function readStoredExperienceMode(): ExperienceMode {
  if (typeof window === "undefined") return "classic";
  try {
    return parseStoredExperienceMode(
      window.localStorage.getItem(EXPERIENCE_MODE_STORAGE_KEY)
    );
  } catch {
    return "classic";
  }
}

export function writeStoredExperienceMode(mode: ExperienceMode): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(EXPERIENCE_MODE_STORAGE_KEY, mode);
    return true;
  } catch {
    return false;
  }
}

/**
 * Records the currently visible portfolio section and its viewport-relative top
 * offset so mode transitions keep the visitor anchored where they are reading.
 */
export function captureScrollAnchor(
  ids: readonly string[] = SECTION_ANCHOR_IDS
): ScrollAnchor | null {
  if (typeof document === "undefined" || typeof window === "undefined") return null;

  // At top of document, stay anchored at top without adjusting scroll.
  if (window.scrollY < 48) {
    return { id: "home", offsetTop: 0 };
  }

  let best: ScrollAnchor | null = null;
  let bestScore = Number.POSITIVE_INFINITY;

  for (const id of ids) {
    const el = document.getElementById(id);
    if (!el) continue;
    const rect = el.getBoundingClientRect();
    // Prefer section whose top is near or just above the navbar (~96px).
    const dist = Math.abs(rect.top - 96);
    const containsMidpoint = rect.top <= window.innerHeight * 0.45 && rect.bottom >= 120;
    const score = containsMidpoint ? dist * 0.5 : dist + 600;
    if (score < bestScore) {
      bestScore = score;
      best = { id, offsetTop: rect.top };
    }
  }

  return best;
}

export function restoreScrollAnchor(anchor: ScrollAnchor | null): void {
  if (!anchor || typeof document === "undefined" || typeof window === "undefined") return;
  if (anchor.id === "home" && anchor.offsetTop === 0) return;

  const el = document.getElementById(anchor.id);
  if (!el) return;
  const currentTop = el.getBoundingClientRect().top;
  const delta = currentTop - anchor.offsetTop;
  if (Math.abs(delta) > 2) {
    window.scrollTo({
      top: Math.max(0, window.scrollY + delta),
      behavior: "instant" as ScrollBehavior,
    });
  }
}
