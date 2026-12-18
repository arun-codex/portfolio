import {
  DIFFICULTY_CONFIG,
  GRID_SIZE,
  MIN_SNAKE_LENGTH,
  POWERUP_LABELS,
  TIME_ATTACK_DURATION_MS,
} from "./constants";
import { hitsFirewall, hitsSelf, isOutOfBounds } from "./collision";
import { calculateLevel } from "./levels";
import { getNextHead, isValidDirectionChange } from "./movement";
import { calculatePacketPoints } from "./scoring";
import type {
  ActivePowerUp,
  Difficulty,
  Direction,
  GameMode,
  GameState,
  Packet,
  PacketType,
  Point,
  PowerUpItem,
  PowerUpType,
} from "./types";

export interface StepResult {
  state: GameState;
  events: Array<
    | { type: "packet"; packetType: PacketType; x: number; y: number }
    | { type: "powerup"; powerUpType: PowerUpType; x: number; y: number }
    | { type: "level_up"; level: number }
    | { type: "shield_break"; x: number; y: number }
    | { type: "gameover"; reason: string }
  >;
}

export function findFreeCell(
  occupied: Point[],
  rng: () => number = Math.random
): Point | null {
  const occupiedSet = new Set(occupied.map((p) => `${p.x},${p.y}`));
  const free: Point[] = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      if (!occupiedSet.has(`${x},${y}`)) {
        free.push({ x, y });
      }
    }
  }
  if (free.length === 0) return null;
  return free[Math.floor(rng() * free.length)];
}

export function createInitialGameState(
  mode: GameMode,
  difficulty: Difficulty,
  rng: () => number = Math.random
): GameState {
  const diff = DIFFICULTY_CONFIG[difficulty];
  const snake: Point[] = [
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 },
  ];

  const firewalls: Point[] = [];
  if (mode === "firewall" || mode === "survival") {
    const count = mode === "survival" ? Math.ceil(diff.initialFirewalls / 2) : diff.initialFirewalls;
    for (let i = 0; i < count; i++) {
      const cell = findFreeCell([...snake, ...firewalls], rng);
      if (cell) firewalls.push(cell);
    }
  }

  const firstPacketCell = findFreeCell([...snake, ...firewalls], rng);
  const packets: Packet[] = firstPacketCell
    ? [{ id: "pkt-0", x: firstPacketCell.x, y: firstPacketCell.y, type: "regular" }]
    : [];

  const baseSpeed = mode === "training" ? diff.baseSpeedMs + 45 : diff.baseSpeedMs;

  return {
    status: "playing",
    mode,
    difficulty,
    snake,
    direction: "RIGHT",
    nextDirection: "RIGHT",
    packets,
    firewalls,
    powerUpItems: [],
    activePowerUps: [],
    score: 0,
    packetsCollected: 0,
    level: 1,
    speedMs: baseSpeed,
    timeRemainingMs: mode === "time_attack" ? TIME_ATTACK_DURATION_MS : 0,
    elapsedMs: 0,
    shieldActive: false,
    usedPowerUpThisRun: false,
    powerUpsCollectedThisRun: 0,
  };
}

export function queueDirection(state: GameState, next: Direction): GameState {
  if (!isValidDirectionChange(state.direction, next)) return state;
  return { ...state, nextDirection: next };
}

export function stepGame(
  state: GameState,
  nowMs: number,
  rng: () => number = Math.random
): StepResult {
  if (state.status !== "playing") {
    return { state, events: [] };
  }

  const events: StepResult["events"] = [];
  const direction = state.nextDirection;
  const nextHead = getNextHead(state.snake[0], direction, state.mode);

  const activePowerUps: ActivePowerUp[] = state.activePowerUps.filter(
    (p) => p.expiresAt > nowMs
  );
  const hasGhost = activePowerUps.some((p) => p.type === "ghost");
  const hasMultiplier = activePowerUps.some((p) => p.type === "multiplier");
  const hasSlow = activePowerUps.some((p) => p.type === "slow");

  // Check collisions
  const hitWall = isOutOfBounds(nextHead, state.mode);
  const hitSelf = hitsSelf(nextHead, state.snake.slice(0, -1));
  const hitFw = !hasGhost && hitsFirewall(nextHead, state.firewalls);

  if (hitWall || hitSelf || hitFw) {
    if (state.shieldActive && !hitWall) {
      events.push({ type: "shield_break", x: nextHead.x, y: nextHead.y });
      const remainingFirewalls = hitFw
        ? state.firewalls.filter((fw) => !(fw.x === nextHead.x && fw.y === nextHead.y))
        : state.firewalls;
      return {
        state: {
          ...state,
          firewalls: remainingFirewalls,
          shieldActive: false,
          activePowerUps: activePowerUps.filter((p) => p.type !== "shield"),
        },
        events,
      };
    }

    const reason = hitWall
      ? "Hit network boundary"
      : hitFw
      ? "Blocked by Firewall"
      : "Self-collision";
    events.push({ type: "gameover", reason });
    return {
      state: { ...state, status: "gameover", gameOverReason: reason },
      events,
    };
  }

  // Move snake
  let nextSnake = [nextHead, ...state.snake];
  let score = state.score;
  let packetsCollected = state.packetsCollected;
  let timeRemainingMs = state.timeRemainingMs;
  let shieldActive = state.shieldActive;
  let usedPowerUpThisRun = state.usedPowerUpThisRun;
  let powerUpsCollectedThisRun = state.powerUpsCollectedThisRun;

  // Check packet collection
  const collectedIdx = state.packets.findIndex(
    (p) => p.x === nextHead.x && p.y === nextHead.y
  );
  let packets = state.packets.filter((p) => !p.expiresAt || p.expiresAt > nowMs);

  if (collectedIdx !== -1) {
    const collected = state.packets[collectedIdx];
    packets = packets.filter((p) => p.id !== collected.id);
    const pts = calculatePacketPoints(collected.type, state.level, hasMultiplier);
    score = Math.max(0, score + pts);

    if (collected.type !== "corrupted") {
      packetsCollected += 1;
    }

    if (collected.type === "recovery" && nextSnake.length > MIN_SNAKE_LENGTH + 1) {
      nextSnake = nextSnake.slice(0, Math.max(MIN_SNAKE_LENGTH, nextSnake.length - 2));
    }

    events.push({
      type: "packet",
      packetType: collected.type,
      x: nextHead.x,
      y: nextHead.y,
    });
  } else {
    nextSnake.pop();
  }

  // Check power-up collection
  let powerUpItems = state.powerUpItems.filter((p) => p.expiresAt > nowMs);
  const puIdx = powerUpItems.findIndex((p) => p.x === nextHead.x && p.y === nextHead.y);
  if (puIdx !== -1) {
    const pu = powerUpItems[puIdx];
    powerUpItems = powerUpItems.filter((p) => p.id !== pu.id);
    usedPowerUpThisRun = true;
    powerUpsCollectedThisRun += 1;

    if (pu.type === "shield") {
      shieldActive = true;
    } else if (pu.type === "recovery" && nextSnake.length > MIN_SNAKE_LENGTH) {
      nextSnake = nextSnake.slice(0, Math.max(MIN_SNAKE_LENGTH, nextSnake.length - 2));
    } else if (pu.type === "time" && state.mode === "time_attack") {
      timeRemainingMs += 10_000;
    }

    const durationMs = POWERUP_LABELS[pu.type].durationMs;
    if (durationMs > 0) {
      activePowerUps.push({
        type: pu.type,
        expiresAt: nowMs + durationMs,
        durationMs,
      });
    }

    events.push({
      type: "powerup",
      powerUpType: pu.type,
      x: nextHead.x,
      y: nextHead.y,
    });
  }

  // Level progression
  const nextLevel = calculateLevel(packetsCollected);
  const firewalls = [...state.firewalls];
  if (nextLevel > state.level) {
    events.push({ type: "level_up", level: nextLevel });
    if (state.mode === "firewall" || state.mode === "survival") {
      const fwCell = findFreeCell([...nextSnake, ...firewalls, ...packets], rng);
      if (fwCell) firewalls.push(fwCell);
    }
  }

  // Packet Magnet: pull nearby collectible packets 1 step toward snake head
  const hasMagnet = activePowerUps.some((p) => p.type === "magnet");
  if (hasMagnet) {
    const blocked = new Set([
      ...nextSnake.map((s) => `${s.x},${s.y}`),
      ...state.firewalls.map((f) => `${f.x},${f.y}`),
    ]);
    packets = packets.map((pkt) => {
      if (pkt.type === "corrupted") return pkt;
      const dist = Math.abs(pkt.x - nextHead.x) + Math.abs(pkt.y - nextHead.y);
      if (dist <= 1 || dist > 5) return pkt;
      const stepX = pkt.x === nextHead.x ? 0 : pkt.x < nextHead.x ? 1 : -1;
      const stepY = pkt.y === nextHead.y ? 0 : pkt.y < nextHead.y ? 1 : -1;
      const cand =
        Math.abs(pkt.x - nextHead.x) >= Math.abs(pkt.y - nextHead.y)
          ? { x: pkt.x + stepX, y: pkt.y }
          : { x: pkt.x, y: pkt.y + stepY };
      if (!blocked.has(`${cand.x},${cand.y}`)) {
        return { ...pkt, x: cand.x, y: cand.y };
      }
      return pkt;
    });
  }

  // Ensure at least one regular packet exists
  if (!packets.some((p) => p.type === "regular")) {
    const cell = findFreeCell([...nextSnake, ...firewalls, ...packets, ...powerUpItems], rng);
    if (cell) {
      packets.push({
        id: `pkt-${nowMs}-${Math.floor(rng() * 1000)}`,
        x: cell.x,
        y: cell.y,
        type: "regular",
      });
    }
  }

  // Occasionally spawn bonus/corrupted packets
  if (packets.length < 3 && rng() < 0.08) {
    const cell = findFreeCell([...nextSnake, ...firewalls, ...packets, ...powerUpItems], rng);
    if (cell) {
      const roll = rng();
      const bonusType: PacketType =
        roll < 0.45 ? "encrypted" : roll < 0.75 ? "critical" : roll < 0.9 ? "corrupted" : "recovery";
      packets.push({
        id: `bonus-${nowMs}-${Math.floor(rng() * 1000)}`,
        x: cell.x,
        y: cell.y,
        type: bonusType,
        expiresAt: nowMs + DIFFICULTY_CONFIG[state.difficulty].bonusDurationMs,
      });
    }
  }

  // Occasionally spawn power-ups (fewer in survival)
  const puChance = state.mode === "survival" ? 0.015 : 0.03;
  if (powerUpItems.length < 1 && rng() < puChance) {
    const cell = findFreeCell([...nextSnake, ...firewalls, ...packets], rng);
    if (cell) {
      const pool: PowerUpType[] =
        state.mode === "time_attack"
          ? ["shield", "slow", "multiplier", "magnet", "ghost", "recovery", "time"]
          : ["shield", "slow", "multiplier", "magnet", "ghost", "recovery"];
      const chosen = pool[Math.floor(rng() * pool.length)];
      powerUpItems.push({
        id: `pu-${nowMs}`,
        x: cell.x,
        y: cell.y,
        type: chosen,
        expiresAt: nowMs + 10_000,
      } satisfies PowerUpItem);
    }
  }

  // Calculate speed
  const diff = DIFFICULTY_CONFIG[state.difficulty];
  const base = state.mode === "training" ? diff.baseSpeedMs + 45 : diff.baseSpeedMs;
  let speedMs = Math.max(diff.minSpeedMs, base - (nextLevel - 1) * diff.speedStepMs);
  if (hasSlow) speedMs = Math.round(speedMs * 1.45);

  return {
    state: {
      ...state,
      snake: nextSnake,
      direction,
      nextDirection: direction,
      packets,
      firewalls,
      powerUpItems,
      activePowerUps,
      score,
      packetsCollected,
      level: nextLevel,
      speedMs,
      timeRemainingMs,
      shieldActive,
      usedPowerUpThisRun,
      powerUpsCollectedThisRun,
    },
    events,
  };
}
