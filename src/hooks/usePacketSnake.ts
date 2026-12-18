"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { evaluateAchievements } from "@/lib/games/packet-snake/achievements";
import { gameAudio } from "@/lib/games/packet-snake/audio";
import { DEFAULT_SETTINGS, GRID_SIZE } from "@/lib/games/packet-snake/constants";
import { createInitialGameState, queueDirection, stepGame } from "@/lib/games/packet-snake/engine";
import { isValidDirectionChange } from "@/lib/games/packet-snake/movement";
import { renderGameBoard } from "@/lib/games/packet-snake/renderer";
import {
  addLeaderboardEntry,
  loadAchievements,
  loadLeaderboard,
  loadSettings,
  loadStats,
  resetStats,
  saveAchievements,
  saveSettings,
  saveStats,
} from "@/lib/games/packet-snake/storage";
import type {
  Achievement,
  Direction,
  GameSettings,
  GameState,
  GameStats,
  LeaderboardEntry,
  Particle,
} from "@/lib/games/packet-snake/types";

export function usePacketSnake() {
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [stats, setStats] = useState<GameStats>(() => loadStats());
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => loadLeaderboard());
  const [achievements, setAchievements] = useState<Achievement[]>(() => loadAchievements());
  const [nickname, setNickname] = useState("guest");
  const [gameState, setGameState] = useState<GameState>(() => ({
    ...createInitialGameState(settings.mode, settings.difficulty),
    status: "menu",
  }));

  const stateRef = useRef<GameState>(gameState);
  const directionQueueRef = useRef<Direction[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastTickRef = useRef<number>(0);
  const lastFrameRef = useRef<number>(0);
  const nicknameRef = useRef(nickname);

  useEffect(() => {
    nicknameRef.current = nickname;
  }, [nickname]);

  useEffect(() => {
    stateRef.current = gameState;
  }, [gameState]);

  useEffect(() => {
    gameAudio.setConfig(settings.soundEnabled, settings.volume);
    saveSettings(settings);
  }, [settings]);

  const spawnParticles = useCallback(
    (gridX: number, gridY: number, color: string) => {
      if (!settings.particles || settings.reducedMotion) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const cell = canvas.width / GRID_SIZE;
      const cx = gridX * cell + cell / 2;
      const cy = gridY * cell + cell / 2;

      for (let i = 0; i < 8; i++) {
        const angle = (Math.PI * 2 * i) / 8;
        particlesRef.current.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * 2.2,
          vy: Math.sin(angle) * 2.2,
          life: 240,
          maxLife: 240,
          color,
          size: 3,
        });
      }
      if (particlesRef.current.length > 60) {
        particlesRef.current = particlesRef.current.slice(-60);
      }
    },
    [settings.particles, settings.reducedMotion]
  );

  const finalizeRun = useCallback(
    (finalState: GameState) => {
      const key = `${finalState.mode}:${finalState.difficulty}`;
      const nextStats: GameStats = {
        ...stats,
        totalGames: stats.totalGames + 1,
        totalPackets: stats.totalPackets + finalState.packetsCollected,
        highestScore: Math.max(stats.highestScore, finalState.score),
        highestLevel: Math.max(stats.highestLevel, finalState.level),
        bestSurvivalMs: Math.max(stats.bestSurvivalMs, finalState.elapsedMs),
        totalPlaytimeMs: stats.totalPlaytimeMs + finalState.elapsedMs,
        powerUpsCollected: stats.powerUpsCollected + finalState.powerUpsCollectedThisRun,
        gamesByMode: {
          ...stats.gamesByMode,
          [finalState.mode]: (stats.gamesByMode[finalState.mode] ?? 0) + 1,
        },
        bestByModeDifficulty: {
          ...stats.bestByModeDifficulty,
          [key]: Math.max(stats.bestByModeDifficulty[key] ?? 0, finalState.score),
        },
      };
      setStats(nextStats);
      saveStats(nextStats);

      const nextAch = evaluateAchievements(achievements, finalState, nextStats);
      setAchievements(nextAch);
      saveAchievements(nextAch);

      if (finalState.score > 0) {
        const cleanNick = nicknameRef.current.trim().slice(0, 16) || "guest";
        const updated = addLeaderboardEntry({
          id: `${Date.now()}`,
          nickname: cleanNick,
          score: finalState.score,
          mode: finalState.mode,
          difficulty: finalState.difficulty,
          level: finalState.level,
          date: new Date().toISOString(),
        });
        setLeaderboard(updated);
      }
    },
    [achievements, stats]
  );

  const startGame = useCallback(() => {
    particlesRef.current = [];
    directionQueueRef.current = [];
    const fresh = createInitialGameState(settings.mode, settings.difficulty);
    stateRef.current = fresh;
    setGameState(fresh);
    lastTickRef.current = performance.now();
  }, [settings.difficulty, settings.mode]);

  const togglePause = useCallback(() => {
    setGameState((prev) => {
      if (prev.status === "playing") return { ...prev, status: "paused" };
      if (prev.status === "paused") {
        lastTickRef.current = performance.now();
        return { ...prev, status: "playing" };
      }
      return prev;
    });
  }, []);

  const pauseIfPlaying = useCallback(() => {
    setGameState((prev) =>
      prev.status === "playing" ? { ...prev, status: "paused" } : prev
    );
  }, []);

  const changeDirection = useCallback((dir: Direction) => {
    const current = stateRef.current;
    if (current.status !== "playing") return;
    const queue = directionQueueRef.current;
    const lastPlanned = queue.length > 0 ? queue[queue.length - 1] : current.direction;
    if (dir !== lastPlanned && isValidDirectionChange(lastPlanned, dir) && queue.length < 2) {
      queue.push(dir);
    }
  }, []);

  // Auto-pause when tab becomes hidden
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) pauseIfPlaying();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [pauseIfPlaying]);

  // Main animation & simulation loop
  useEffect(() => {
    let rafId: number;

    const loop = (now: number) => {
      const dt = lastFrameRef.current ? now - lastFrameRef.current : 16;
      lastFrameRef.current = now;

      const current = stateRef.current;
      if (current.status === "playing") {
        if (current.mode === "time_attack") {
          const remaining = Math.max(0, current.timeRemainingMs - dt);
          if (remaining === 0) {
            const ended: GameState = {
              ...current,
              status: "gameover",
              timeRemainingMs: 0,
              gameOverReason: "Time's up!",
            };
            stateRef.current = ended;
            setGameState(ended);
            gameAudio.playGameOver();
            finalizeRun(ended);
          } else {
            current.timeRemainingMs = remaining;
          }
        }
        current.elapsedMs += dt;

        if (now - lastTickRef.current >= current.speedMs) {
          lastTickRef.current = now;
          let prepared = current;
          if (directionQueueRef.current.length > 0) {
            const nextDir = directionQueueRef.current.shift()!;
            prepared = queueDirection(current, nextDir);
          }

          const { state: nextState, events } = stepGame(prepared, now);
          stateRef.current = nextState;
          setGameState(nextState);

          for (const ev of events) {
            if (ev.type === "packet") {
              if (ev.packetType === "regular") {
                gameAudio.playPacket();
                spawnParticles(ev.x, ev.y, "#00ff88");
              } else {
                gameAudio.playBonus();
                spawnParticles(ev.x, ev.y, "#22d3ee");
              }
            } else if (ev.type === "powerup") {
              gameAudio.playPowerUp();
              spawnParticles(ev.x, ev.y, "#facc15");
            } else if (ev.type === "level_up") {
              gameAudio.playLevelUp();
            } else if (ev.type === "gameover") {
              gameAudio.playGameOver();
              if (settings.vibration && typeof navigator !== "undefined" && navigator.vibrate) {
                navigator.vibrate(120);
              }
              finalizeRun(nextState);
            }
          }
        }
      }

      // Update particles
      particlesRef.current = particlesRef.current
        .map((p) => ({
          ...p,
          x: p.x + p.vx,
          y: p.y + p.vy,
          life: p.life - dt,
        }))
        .filter((p) => p.life > 0);

      // Render canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          renderGameBoard(
            ctx,
            canvas.width,
            canvas.height,
            stateRef.current,
            particlesRef.current,
            settings.showGrid,
            now
          );
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [finalizeRun, settings.showGrid, settings.vibration, spawnParticles]);

  const personalBest =
    stats.bestByModeDifficulty[`${settings.mode}:${settings.difficulty}`] ?? 0;

  return {
    canvasRef,
    gameState,
    settings,
    setSettings,
    resetSettings: () => setSettings(DEFAULT_SETTINGS),
    stats,
    resetStats: () => setStats(resetStats()),
    leaderboard,
    achievements,
    nickname,
    setNickname,
    personalBest,
    startGame,
    togglePause,
    pauseIfPlaying,
    changeDirection,
  };
}
