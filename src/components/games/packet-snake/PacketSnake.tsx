"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Settings,
  Trophy,
  Award,
  HelpCircle,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import { usePacketSnake } from "@/hooks/usePacketSnake";
import {
  DIFFICULTY_CONFIG,
  MODE_CONFIG,
  POWERUP_LABELS,
} from "@/lib/games/packet-snake/constants";
import { getLevelName } from "@/lib/games/packet-snake/levels";
import type { Difficulty, GameMode } from "@/lib/games/packet-snake/types";

type ActiveTab = "game" | "settings" | "leaderboard" | "achievements" | "help";

export function PacketSnake() {
  const {
    canvasRef,
    gameState,
    settings,
    setSettings,
    resetSettings,
    stats,
    resetStats,
    leaderboard,
    achievements,
    nickname,
    setNickname,
    personalBest,
    startGame,
    togglePause,
    pauseIfPlaying,
    changeDirection,
  } = usePacketSnake();

  const [tab, setTab] = useState<ActiveTab>("game");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [confirmResetStats, setConfirmResetStats] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const handleStartAndFocus = useCallback(() => {
    startGame();
    requestAnimationFrame(() => {
      containerRef.current?.focus({ preventScroll: true });
    });
  }, [startGame]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) {
        return;
      }

      if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
        if (gameState.status === "playing") {
          e.preventDefault();
          changeDirection("UP");
        }
      } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
        if (gameState.status === "playing") {
          e.preventDefault();
          changeDirection("DOWN");
        }
      } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        if (gameState.status === "playing") {
          e.preventDefault();
          changeDirection("LEFT");
        }
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        if (gameState.status === "playing") {
          e.preventDefault();
          changeDirection("RIGHT");
        }
      } else if (e.key === " ") {
        if (gameState.status === "playing" || gameState.status === "paused") {
          e.preventDefault();
          togglePause();
        }
      } else if (e.key === "r" || e.key === "R") {
        if (gameState.status === "gameover") {
          handleStartAndFocus();
        }
      } else if (e.key === "Escape") {
        if (isFullscreen) setIsFullscreen(false);
        else if (tab !== "game") setTab("game");
        else pauseIfPlaying();
      } else if (e.key === "m" || e.key === "M") {
        setSettings((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
      } else if (e.key === "f" || e.key === "F") {
        setIsFullscreen((prev) => !prev);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [changeDirection, gameState.status, handleStartAndFocus, isFullscreen, pauseIfPlaying, setSettings, tab, togglePause]);

  const handleTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    if (Math.abs(dx) < 20 && Math.abs(dy) < 20) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      changeDirection(dx > 0 ? "RIGHT" : "LEFT");
    } else {
      changeDirection(dy > 0 ? "DOWN" : "UP");
    }
  };

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      aria-label="Packet Snake 2.0 Game"
      className={
        isFullscreen
          ? "fixed inset-0 z-[220] flex flex-col overflow-auto bg-[#050807] p-4 font-mono text-white outline-none"
          : "mx-auto max-w-4xl rounded-2xl border border-[#00ff88]/30 bg-[#050807]/95 p-4 font-mono text-white shadow-2xl outline-none md:p-6"
      }
    >
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#00ff88]/20 pb-3">
        <div>
          <h2 className="text-base font-bold tracking-wider text-[#00ff88] md:text-lg">
            PACKET SNAKE 2.0
          </h2>
          <p className="text-[11px] text-white/60">
            {MODE_CONFIG[settings.mode].label} · {DIFFICULTY_CONFIG[settings.difficulty].label}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSettings((p) => ({ ...p, soundEnabled: !p.soundEnabled }))}
            aria-label={settings.soundEnabled ? "Mute sound" : "Unmute sound"}
            className="rounded-lg border border-[#00ff88]/25 p-2 text-[#00ff88] hover:bg-[#00ff88]/10"
          >
            {settings.soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setTab(tab === "settings" ? "game" : "settings")}
            aria-label="Settings"
            className={`rounded-lg border p-2 transition ${
              tab === "settings"
                ? "border-[#00ff88] bg-[#00ff88]/15 text-[#00ff88]"
                : "border-[#00ff88]/25 text-white/80 hover:bg-[#00ff88]/10 hover:text-[#00ff88]"
            }`}
          >
            <Settings className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setTab(tab === "leaderboard" ? "game" : "leaderboard")}
            aria-label="Leaderboard"
            className={`rounded-lg border p-2 transition ${
              tab === "leaderboard"
                ? "border-[#00ff88] bg-[#00ff88]/15 text-[#00ff88]"
                : "border-[#00ff88]/25 text-white/80 hover:bg-[#00ff88]/10 hover:text-[#00ff88]"
            }`}
          >
            <Trophy className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setTab(tab === "achievements" ? "game" : "achievements")}
            aria-label="Achievements"
            className={`rounded-lg border p-2 transition ${
              tab === "achievements"
                ? "border-[#00ff88] bg-[#00ff88]/15 text-[#00ff88]"
                : "border-[#00ff88]/25 text-white/80 hover:bg-[#00ff88]/10 hover:text-[#00ff88]"
            }`}
          >
            <Award className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setTab(tab === "help" ? "game" : "help")}
            aria-label="How to Play"
            className={`rounded-lg border p-2 transition ${
              tab === "help"
                ? "border-[#00ff88] bg-[#00ff88]/15 text-[#00ff88]"
                : "border-[#00ff88]/25 text-white/80 hover:bg-[#00ff88]/10 hover:text-[#00ff88]"
            }`}
          >
            <HelpCircle className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsFullscreen((p) => !p)}
            aria-label={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            className="rounded-lg border border-[#00ff88]/25 p-2 text-white/80 hover:bg-[#00ff88]/10 hover:text-[#00ff88]"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* HUD */}
      <div className="mb-4 grid grid-cols-2 gap-2 text-xs sm:grid-cols-5" aria-live="polite">
        <div className="rounded-lg border border-[#00ff88]/20 bg-black/50 p-2">
          <div className="text-[10px] text-white/50">SCORE</div>
          <div className="text-sm font-bold text-[#00ff88]">{gameState.score}</div>
        </div>
        <div className="rounded-lg border border-[#00ff88]/20 bg-black/50 p-2">
          <div className="text-[10px] text-white/50">BEST</div>
          <div className="text-sm font-bold text-cyan-300">{personalBest}</div>
        </div>
        <div className="rounded-lg border border-[#00ff88]/20 bg-black/50 p-2">
          <div className="text-[10px] text-white/50">LEVEL {gameState.level}</div>
          <div className="truncate text-[11px] font-semibold text-white">
            {getLevelName(gameState.level)}
          </div>
        </div>
        <div className="rounded-lg border border-[#00ff88]/20 bg-black/50 p-2">
          <div className="text-[10px] text-white/50">PACKETS</div>
          <div className="text-sm font-bold text-white">{gameState.packetsCollected}</div>
        </div>
        <div className="rounded-lg border border-[#00ff88]/20 bg-black/50 p-2">
          <div className="text-[10px] text-white/50">
            {gameState.mode === "time_attack" ? "TIME LEFT" : "SPEED"}
          </div>
          <div className="text-sm font-bold text-amber-300">
            {gameState.mode === "time_attack"
              ? `${Math.ceil(gameState.timeRemainingMs / 1000)}s`
              : `${Math.round(1000 / gameState.speedMs)}/s`}
          </div>
        </div>
      </div>

      {/* Active Power-Ups */}
      {gameState.activePowerUps.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-2">
          {gameState.activePowerUps.map((pu) => (
            <span
              key={pu.type}
              className="rounded-full border border-cyan-400/40 bg-cyan-950/40 px-2.5 py-0.5 text-[11px] text-cyan-200"
            >
              {POWERUP_LABELS[pu.type].icon} {POWERUP_LABELS[pu.type].name}
            </span>
          ))}
        </div>
      )}

      {/* Main Content */}
      {tab === "game" && (
        <div className="flex flex-col items-center">
          <div
            onClick={() => containerRef.current?.focus({ preventScroll: true })}
            className="relative w-full max-w-[440px] touch-none overflow-hidden rounded-xl border border-[#00ff88]/30"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <canvas
              ref={canvasRef}
              width={440}
              height={440}
              className="block aspect-square w-full"
            />

            {gameState.status !== "playing" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 p-4 text-center backdrop-blur-sm">
                {gameState.status === "gameover" && (
                  <>
                    <div className="text-lg font-bold text-red-400">CONNECTION TERMINATED</div>
                    <p className="mt-1 text-xs text-white/70">{gameState.gameOverReason}</p>
                    <p className="mt-2 text-sm text-[#00ff88]">Final Score: {gameState.score}</p>
                  </>
                )}
                {gameState.status === "paused" && (
                  <div className="text-lg font-bold text-amber-300">PAUSED</div>
                )}
                {gameState.status === "menu" && (
                  <div className="space-y-2">
                    <div className="text-sm text-white/85">
                      Collect packets, avoid firewalls &amp; corrupted nodes.
                    </div>
                    <div className="text-[11px] text-white/50">
                      {MODE_CONFIG[settings.mode].description}
                    </div>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {gameState.status === "paused" ? (
                    <button
                      type="button"
                      onClick={() => {
                        togglePause();
                        containerRef.current?.focus({ preventScroll: true });
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#00ff88] px-4 py-2 text-xs font-bold text-black hover:opacity-90"
                    >
                      <Play className="h-3.5 w-3.5" /> Resume
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleStartAndFocus}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#00ff88] px-4 py-2 text-xs font-bold text-black hover:opacity-90"
                    >
                      <Play className="h-3.5 w-3.5" />{" "}
                      {gameState.status === "gameover" ? "Restart" : "Start Game"}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Action Controls */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            {gameState.status === "playing" && (
              <button
                type="button"
                onClick={togglePause}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#00ff88]/30 px-3 py-1.5 text-xs text-white hover:bg-[#00ff88]/10"
              >
                <Pause className="h-3.5 w-3.5" /> Pause
              </button>
            )}
            <button
              type="button"
              onClick={handleStartAndFocus}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#00ff88]/30 px-3 py-1.5 text-xs text-white hover:bg-[#00ff88]/10"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Restart
            </button>
          </div>

          {/* Mobile D-Pad */}
          <div className="mt-4 grid grid-cols-3 gap-1.5 md:hidden">
            <div />
            <button
              type="button"
              onClick={() => changeDirection("UP")}
              aria-label="Move Up"
              className="flex h-11 w-14 items-center justify-center rounded-lg border border-[#00ff88]/30 bg-black/60 text-[#00ff88]"
            >
              <ArrowUp className="h-5 w-5" />
            </button>
            <div />
            <button
              type="button"
              onClick={() => changeDirection("LEFT")}
              aria-label="Move Left"
              className="flex h-11 w-14 items-center justify-center rounded-lg border border-[#00ff88]/30 bg-black/60 text-[#00ff88]"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => changeDirection("DOWN")}
              aria-label="Move Down"
              className="flex h-11 w-14 items-center justify-center rounded-lg border border-[#00ff88]/30 bg-black/60 text-[#00ff88]"
            >
              <ArrowDown className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => changeDirection("RIGHT")}
              aria-label="Move Right"
              className="flex h-11 w-14 items-center justify-center rounded-lg border border-[#00ff88]/30 bg-black/60 text-[#00ff88]"
            >
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      {tab === "settings" && (
        <div className="space-y-4 text-xs">
          <div>
            <label className="mb-1 block text-white/60">PLAYER NICKNAME</label>
            <input
              type="text"
              value={nickname}
              maxLength={16}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="guest"
              className="w-full max-w-xs rounded-lg border border-[#00ff88]/30 bg-black/60 px-3 py-1.5 text-white outline-none focus:border-[#00ff88]"
            />
          </div>

          <div>
            <label className="mb-1 block text-white/60">GAME MODE</label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {(Object.keys(MODE_CONFIG) as GameMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setSettings((p) => ({ ...p, mode: m }))}
                  className={`rounded-lg border p-2 text-left ${
                    settings.mode === m
                      ? "border-[#00ff88] bg-[#00ff88]/15 text-[#00ff88]"
                      : "border-white/15 text-white/75"
                  }`}
                >
                  <div className="font-bold">{MODE_CONFIG[m].label}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-white/60">DIFFICULTY</label>
            <div className="grid grid-cols-4 gap-2">
              {(Object.keys(DIFFICULTY_CONFIG) as Difficulty[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSettings((p) => ({ ...p, difficulty: d }))}
                  className={`rounded-lg border p-2 font-bold ${
                    settings.difficulty === d
                      ? "border-[#00ff88] bg-[#00ff88]/15 text-[#00ff88]"
                      : "border-white/15 text-white/75"
                  }`}
                >
                  {DIFFICULTY_CONFIG[d].label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-white/60">
              VOLUME ({Math.round(settings.volume * 100)}%)
            </label>
            <input
              type="range"
              min={0}
              max={1}
              step={0.1}
              value={settings.volume}
              onChange={(e) => setSettings((p) => ({ ...p, volume: Number(e.target.value) }))}
              className="w-full max-w-xs accent-[#00ff88]"
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={settings.showGrid}
                onChange={(e) => setSettings((p) => ({ ...p, showGrid: e.target.checked }))}
              />
              Show Grid
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={settings.particles}
                onChange={(e) => setSettings((p) => ({ ...p, particles: e.target.checked }))}
              />
              Particles
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={settings.vibration}
                onChange={(e) => setSettings((p) => ({ ...p, vibration: e.target.checked }))}
              />
              Vibration
            </label>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={resetSettings}
              className="rounded-lg border border-white/20 px-3 py-1.5 text-white/80 hover:bg-white/10"
            >
              Reset Settings
            </button>
            {!confirmResetStats ? (
              <button
                type="button"
                onClick={() => setConfirmResetStats(true)}
                className="rounded-lg border border-red-500/40 px-3 py-1.5 text-red-300 hover:bg-red-500/10"
              >
                Reset Statistics
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  resetStats();
                  setConfirmResetStats(false);
                }}
                className="rounded-lg border border-red-500 bg-red-600/20 px-3 py-1.5 font-bold text-red-200"
              >
                Confirm Reset Stats
              </button>
            )}
            <button
              type="button"
              onClick={() => setTab("game")}
              className="ml-auto rounded-lg bg-[#00ff88] px-3 py-1.5 font-bold text-black"
            >
              Back to Game
            </button>
          </div>
        </div>
      )}

      {tab === "leaderboard" && (
        <div className="text-xs">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-white/60">Local Browser Leaderboard (Top 10)</p>
            <button
              type="button"
              onClick={() => setTab("game")}
              className="text-[#00ff88] hover:underline"
            >
              Back to Game
            </button>
          </div>
          {leaderboard.length === 0 ? (
            <p className="text-white/50">No scores recorded yet. Play a run!</p>
          ) : (
            <div className="space-y-1.5">
              {leaderboard.map((entry, idx) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between rounded-lg border border-white/10 bg-black/40 px-3 py-2"
                >
                  <span>
                    #{idx + 1} · {entry.nickname} · {entry.mode} ({entry.difficulty})
                  </span>
                  <span className="font-bold text-[#00ff88]">{entry.score}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "achievements" && (
        <div className="space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <p className="text-white/60">
              Achievements ({achievements.filter((a) => a.unlocked).length}/{achievements.length})
            </p>
            <button
              type="button"
              onClick={() => setTab("game")}
              className="text-[#00ff88] hover:underline"
            >
              Back to Game
            </button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {achievements.map((ach) => (
              <div
                key={ach.id}
                className={`rounded-lg border p-2.5 ${
                  ach.unlocked
                    ? "border-[#00ff88]/50 bg-[#00ff88]/10"
                    : "border-white/10 bg-black/40 opacity-60"
                }`}
              >
                <div className="font-bold text-white">{ach.name}</div>
                <div className="text-[11px] text-white/60">{ach.description}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "help" && (
        <div className="space-y-2 text-xs text-white/80">
          <p>
            <strong className="text-[#00ff88]">Controls:</strong> WASD / Arrow Keys (or Swipe /
            D-Pad on mobile). Space to Pause, R to Restart after Game Over, M to Mute, F for
            Fullscreen.
          </p>
          <p>
            <strong className="text-[#00ff88]">Packets:</strong> ● Regular (+10), ◆ Encrypted
            (+25), ★ Critical (+50, timed), ✕ Corrupted (-15), + Recovery (trims tail).
          </p>
          <p>
            <strong className="text-[#00ff88]">Power-Ups:</strong> 🛡️ Shield, 🐢 Slow Network, ⚡
            2x Multiplier, 🧲 Packet Magnet, 👻 Ghost Protocol, 💙 Recovery, ⏱️ Time Extension.
          </p>
          <p>
            <strong className="text-[#00ff88]">Stats:</strong> Total Games: {stats.totalGames} ·
            Total Packets: {stats.totalPackets} · Highest Score: {stats.highestScore}
          </p>
        </div>
      )}
    </div>
  );
}
