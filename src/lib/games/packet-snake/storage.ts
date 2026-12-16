import { DEFAULT_ACHIEVEMENTS } from "./achievements";
import { DEFAULT_SETTINGS } from "./constants";
import type { Achievement, GameSettings, GameStats, LeaderboardEntry } from "./types";

const KEYS = {
  settings: "packet-snake:settings:v2",
  stats: "packet-snake:stats:v2",
  leaderboard: "packet-snake:leaderboard:v2",
  achievements: "packet-snake:achievements:v2",
} as const;

export const DEFAULT_STATS: GameStats = {
  totalGames: 0,
  totalPackets: 0,
  highestScore: 0,
  highestLevel: 1,
  bestSurvivalMs: 0,
  totalPlaytimeMs: 0,
  powerUpsCollected: 0,
  gamesByMode: {
    classic: 0,
    firewall: 0,
    endless: 0,
    time_attack: 0,
    survival: 0,
    training: 0,
  },
  bestByModeDifficulty: {},
};

function safeRead<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSettings(): GameSettings {
  return { ...DEFAULT_SETTINGS, ...safeRead<Partial<GameSettings>>(KEYS.settings, {}) };
}

export function saveSettings(settings: GameSettings): void {
  safeWrite(KEYS.settings, settings);
}

export function loadStats(): GameStats {
  const parsed = safeRead<Partial<GameStats>>(KEYS.stats, {});
  return {
    ...DEFAULT_STATS,
    ...parsed,
    gamesByMode: { ...DEFAULT_STATS.gamesByMode, ...(parsed.gamesByMode ?? {}) },
    bestByModeDifficulty: { ...(parsed.bestByModeDifficulty ?? {}) },
  };
}

export function saveStats(stats: GameStats): void {
  safeWrite(KEYS.stats, stats);
}

export function resetStats(): GameStats {
  saveStats(DEFAULT_STATS);
  return DEFAULT_STATS;
}

export function loadLeaderboard(): LeaderboardEntry[] {
  const list = safeRead<unknown>(KEYS.leaderboard, []);
  if (!Array.isArray(list)) return [];
  return list
    .filter(
      (item): item is LeaderboardEntry =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as LeaderboardEntry).score === "number"
    )
    .slice(0, 10);
}

export function addLeaderboardEntry(entry: LeaderboardEntry): LeaderboardEntry[] {
  const current = loadLeaderboard();
  const next = [...current, entry]
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
  safeWrite(KEYS.leaderboard, next);
  return next;
}

export function loadAchievements(): Achievement[] {
  const saved = safeRead<unknown>(KEYS.achievements, null);
  if (!Array.isArray(saved)) return DEFAULT_ACHIEVEMENTS;
  const map = new Map<string, Achievement>();
  for (const item of saved) {
    if (item && typeof (item as Achievement).id === "string") {
      map.set((item as Achievement).id, item as Achievement);
    }
  }
  return DEFAULT_ACHIEVEMENTS.map((def) => map.get(def.id) ?? def);
}

export function saveAchievements(achievements: Achievement[]): void {
  safeWrite(KEYS.achievements, achievements);
}
