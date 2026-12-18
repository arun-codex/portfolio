import type { Difficulty, GameMode, GameSettings, PowerUpType } from "./types";

export const GRID_SIZE = 20;
export const MIN_SNAKE_LENGTH = 3;
export const TIME_ATTACK_DURATION_MS = 60_000;

export const DIFFICULTY_CONFIG: Record<
  Difficulty,
  {
    label: string;
    baseSpeedMs: number;
    minSpeedMs: number;
    speedStepMs: number;
    initialFirewalls: number;
    bonusDurationMs: number;
  }
> = {
  easy: {
    label: "Easy",
    baseSpeedMs: 165,
    minSpeedMs: 85,
    speedStepMs: 3,
    initialFirewalls: 3,
    bonusDurationMs: 10_000,
  },
  medium: {
    label: "Medium",
    baseSpeedMs: 130,
    minSpeedMs: 68,
    speedStepMs: 4,
    initialFirewalls: 6,
    bonusDurationMs: 8_000,
  },
  hard: {
    label: "Hard",
    baseSpeedMs: 100,
    minSpeedMs: 55,
    speedStepMs: 5,
    initialFirewalls: 10,
    bonusDurationMs: 6_000,
  },
  expert: {
    label: "Expert",
    baseSpeedMs: 80,
    minSpeedMs: 45,
    speedStepMs: 6,
    initialFirewalls: 14,
    bonusDurationMs: 5_000,
  },
};

export const MODE_CONFIG: Record<
  GameMode,
  { label: string; description: string }
> = {
  classic: {
    label: "Classic",
    description: "Wrap through walls, collect packets & avoid self-collision.",
  },
  firewall: {
    label: "Firewall",
    description: "Network firewall obstacles increase as you level up.",
  },
  endless: {
    label: "Endless Network",
    description: "Wrap through opposite board edges as speed escalates.",
  },
  time_attack: {
    label: "Time Attack",
    description: "60 seconds to collect as many packets as possible.",
  },
  survival: {
    label: "Survival",
    description: "Increasing speed, progressive firewalls, limited power-ups.",
  },
  training: {
    label: "Training",
    description: "Slower speed and simplified board for practice.",
  },
};

export const LEVEL_NAMES: string[] = [
  "Network Rookie",
  "Packet Collector",
  "Protocol Explorer",
  "Firewall Navigator",
  "Network Operator",
  "Security Analyst",
  "SOC Defender",
  "Cyber Architect",
  "Digital Guardian",
  "Network Master",
];

export const POWERUP_LABELS: Record<PowerUpType, { name: string; icon: string; durationMs: number }> = {
  shield: { name: "Firewall Shield", icon: "🛡️", durationMs: 12_000 },
  slow: { name: "Slow Network", icon: "🐢", durationMs: 8_000 },
  multiplier: { name: "2x Multiplier", icon: "⚡", durationMs: 10_000 },
  magnet: { name: "Packet Magnet", icon: "🧲", durationMs: 8_000 },
  ghost: { name: "Ghost Protocol", icon: "👻", durationMs: 7_000 },
  recovery: { name: "Network Recovery", icon: "💙", durationMs: 0 },
  time: { name: "Time Extension", icon: "⏱️", durationMs: 0 },
};

export const DEFAULT_SETTINGS: GameSettings = {
  mode: "classic",
  difficulty: "medium",
  soundEnabled: true,
  volume: 0.4,
  vibration: true,
  particles: true,
  reducedMotion: false,
  showGrid: true,
};
