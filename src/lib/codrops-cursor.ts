// Adapted from Codrops Sketch 017 (MIT); see docs/CODROPS_CURSOR.md.
export const CURSOR_RADIUS = 20;
export const CURSOR_HOVER_RADIUS = 60;
export const CURSOR_BURST_MS = 3000;

export function cursorBurst(elapsedMs: number) {
  const t = Math.max(0, Math.min(1, elapsedMs / CURSOR_BURST_MS));
  const eased = 1 - (1 - t) ** 5; // power4.out
  return {
    radius: CURSOR_RADIUS + (CURSOR_HOVER_RADIUS - CURSOR_RADIUS) * eased,
    opacity: 1 - eased,
    frequency: 0.13 + 0.02 * eased,
    active: t < 1,
  };
}

export function cursorFollow(current: number, target: number, elapsedMs: number) {
  const weight = 1 - 0.85 ** (Math.max(0, elapsedMs) / (1000 / 60));
  return current + (target - current) * weight;
}

export function cursorTarget(target: Element) {
  if (target.closest("input, textarea, select, [contenteditable]:not([contenteditable='false']), [data-no-liquid-cursor]")) {
    return null;
  }
  const control = target.closest("a[href], button, [role='button'], [role='link'], summary");
  return control && !control.closest(":disabled, [aria-disabled='true'], [inert]") ? control : null;
}
