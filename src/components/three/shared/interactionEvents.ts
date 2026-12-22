export type CyberRingEventType = "hover-scan" | "scan-end" | "click-pulse";

export interface CyberRingEventDetail {
  type: CyberRingEventType;
  /** Optional portrait bounding rect in CSS pixels at the time of the event. */
  centerX?: number;
  centerY?: number;
  radius?: number;
  timestamp: number;
}

export const CYBER_RING_EVENT_NAME = "arunx:cyber-rings";

export function emitCyberRingEvent(
  type: CyberRingEventType,
  coords?: { centerX: number; centerY: number; radius: number }
): void {
  if (typeof window === "undefined") return;
  const detail: CyberRingEventDetail = {
    type,
    centerX: coords?.centerX,
    centerY: coords?.centerY,
    radius: coords?.radius,
    timestamp: performance.now(),
  };
  window.dispatchEvent(new CustomEvent<CyberRingEventDetail>(CYBER_RING_EVENT_NAME, { detail }));
}

export function subscribeCyberRingEvents(
  handler: (detail: CyberRingEventDetail) => void
): () => void {
  if (typeof window === "undefined") return () => {};
  const listener = (event: Event) => {
    const custom = event as CustomEvent<CyberRingEventDetail>;
    if (custom.detail && typeof custom.detail.type === "string") {
      handler(custom.detail);
    }
  };
  window.addEventListener(CYBER_RING_EVENT_NAME, listener);
  return () => window.removeEventListener(CYBER_RING_EVENT_NAME, listener);
}

export type IdCardEventType = "drag-start" | "drag-move" | "release" | "flip";

export interface IdCardEventDetail {
  type: IdCardEventType;
  screenX?: number;
  screenY?: number;
  timestamp: number;
}

export const ID_CARD_EVENT_NAME = "arunx:id-card";

export function emitIdCardEvent(
  type: IdCardEventType,
  coords?: { screenX: number; screenY: number }
): void {
  if (typeof window === "undefined") return;
  const detail: IdCardEventDetail = {
    type,
    screenX: coords?.screenX,
    screenY: coords?.screenY,
    timestamp: performance.now(),
  };
  window.dispatchEvent(new CustomEvent<IdCardEventDetail>(ID_CARD_EVENT_NAME, { detail }));
}

export function subscribeIdCardEvents(
  handler: (detail: IdCardEventDetail) => void
): () => void {
  if (typeof window === "undefined") return () => {};
  const listener = (event: Event) => {
    const custom = event as CustomEvent<IdCardEventDetail>;
    if (custom.detail && typeof custom.detail.type === "string") {
      handler(custom.detail);
    }
  };
  window.addEventListener(ID_CARD_EVENT_NAME, listener);
  return () => window.removeEventListener(ID_CARD_EVENT_NAME, listener);
}

export type ProjectShowcaseEventType =
  | "project-change"
  | "laptop-open"
  | "preview-open"
  | "preview-close";

export interface ProjectShowcaseEventDetail {
  type: ProjectShowcaseEventType;
  screenX?: number;
  screenY?: number;
  timestamp: number;
}

export const PROJECT_SHOWCASE_EVENT_NAME = "arunx:project-showcase";

export function emitProjectShowcaseEvent(
  type: ProjectShowcaseEventType,
  coords?: { screenX: number; screenY: number }
): void {
  if (typeof window === "undefined") return;
  const detail: ProjectShowcaseEventDetail = {
    type,
    screenX: coords?.screenX,
    screenY: coords?.screenY,
    timestamp: performance.now(),
  };
  window.dispatchEvent(
    new CustomEvent<ProjectShowcaseEventDetail>(PROJECT_SHOWCASE_EVENT_NAME, { detail })
  );
}

export function subscribeProjectShowcaseEvents(
  handler: (detail: ProjectShowcaseEventDetail) => void
): () => void {
  if (typeof window === "undefined") return () => {};
  const listener = (event: Event) => {
    const custom = event as CustomEvent<ProjectShowcaseEventDetail>;
    if (custom.detail && typeof custom.detail.type === "string") {
      handler(custom.detail);
    }
  };
  window.addEventListener(PROJECT_SHOWCASE_EVENT_NAME, listener);
  return () => window.removeEventListener(PROJECT_SHOWCASE_EVENT_NAME, listener);
}

export type SkillsExplorerEventType =
  | "skill-hover"
  | "skill-select"
  | "category-change"
  | "navigate-project";

export interface SkillsExplorerEventDetail {
  type: SkillsExplorerEventType;
  skillName?: string;
  category?: string;
  projectId?: string;
  screenX?: number;
  screenY?: number;
  timestamp: number;
}

export const SKILLS_EXPLORER_EVENT_NAME = "arunx:skills-explorer";

export function emitSkillsExplorerEvent(
  type: SkillsExplorerEventType,
  payload?: Omit<SkillsExplorerEventDetail, "type" | "timestamp">
): void {
  if (typeof window === "undefined") return;
  const detail: SkillsExplorerEventDetail = {
    type,
    ...payload,
    timestamp: performance.now(),
  };
  window.dispatchEvent(
    new CustomEvent<SkillsExplorerEventDetail>(SKILLS_EXPLORER_EVENT_NAME, { detail })
  );
}

export function subscribeSkillsExplorerEvents(
  handler: (detail: SkillsExplorerEventDetail) => void
): () => void {
  if (typeof window === "undefined") return () => {};
  const listener = (event: Event) => {
    const custom = event as CustomEvent<SkillsExplorerEventDetail>;
    if (custom.detail && typeof custom.detail.type === "string") {
      handler(custom.detail);
    }
  };
  window.addEventListener(SKILLS_EXPLORER_EVENT_NAME, listener);
  return () => window.removeEventListener(SKILLS_EXPLORER_EVENT_NAME, listener);
}
