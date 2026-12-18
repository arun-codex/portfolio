export type Direction = "UP" | "DOWN" | "LEFT" | "RIGHT";

export interface Point {
  x: number;
  y: number;
}

export type GameMode =
  | "classic"
  | "firewall"
  | "endless"
  | "time_attack"
  | "survival"
  | "training";

export type Difficulty = "easy" | "medium" | "hard" | "expert";

export type GameStatus = "menu" | "playing" | "paused" | "gameover";

export type PacketType =
  | "regular"
  | "encrypted"
  | "critical"
  | "corrupted"
  | "recovery";

export interface Packet {
  id: string;
  x: number;
  y: number;
  type: PacketType;
  expiresAt?: number;
}

export type PowerUpType =
  | "shield"
  | "slow"
  | "multiplier"
  | "magnet"
  | "ghost"
  | "recovery"
  | "time";

export interface PowerUpItem {
  id: string;
  x: number;
  y: number;
  type: PowerUpType;
  expiresAt: number;
}

export interface ActivePowerUp {
  type: PowerUpType;
  expiresAt: number;
  durationMs: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface GameSettings {
  mode: GameMode;
  difficulty: Difficulty;
  soundEnabled: boolean;
  volume: number;
  vibration: boolean;
  particles: boolean;
  reducedMotion: boolean;
  showGrid: boolean;
}

export interface LeaderboardEntry {
  id: string;
  nickname: string;
  score: number;
  mode: GameMode;
  difficulty: Difficulty;
  level: number;
  date: string;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  unlocked: boolean;
  unlockedAt?: string;
}

export interface GameStats {
  totalGames: number;
  totalPackets: number;
  highestScore: number;
  highestLevel: number;
  bestSurvivalMs: number;
  totalPlaytimeMs: number;
  powerUpsCollected: number;
  gamesByMode: Record<GameMode, number>;
  bestByModeDifficulty: Record<string, number>;
}

export interface GameState {
  status: GameStatus;
  mode: GameMode;
  difficulty: Difficulty;
  snake: Point[];
  direction: Direction;
  nextDirection: Direction;
  packets: Packet[];
  firewalls: Point[];
  powerUpItems: PowerUpItem[];
  activePowerUps: ActivePowerUp[];
  score: number;
  packetsCollected: number;
  level: number;
  speedMs: number;
  timeRemainingMs: number;
  elapsedMs: number;
  shieldActive: boolean;
  usedPowerUpThisRun: boolean;
  powerUpsCollectedThisRun: number;
  gameOverReason?: string;
}
