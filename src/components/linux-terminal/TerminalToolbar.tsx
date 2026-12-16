"use client";

import {
  Maximize2,
  Minimize2,
  RotateCw,
  Power,
  Trash2,
  Save,
  Settings,
  Eraser,
  Pause,
  Play,
} from "lucide-react";
import type { VMStatus } from "@/lib/terminal/emulator";

interface TerminalToolbarProps {
  status: VMStatus;
  isFullscreen: boolean;
  showSettings: boolean;
  onClear: () => void;
  onPause: () => void;
  onResume: () => void;
  onRestart: () => void;
  onReset: () => void;
  onShutdown: () => void;
  onSave: () => void;
  onToggleFullscreen: () => void;
  onToggleSettings: () => void;
}

export function TerminalToolbar({
  status,
  isFullscreen,
  showSettings,
  onClear,
  onPause,
  onResume,
  onRestart,
  onReset,
  onShutdown,
  onSave,
  onToggleFullscreen,
  onToggleSettings,
}: TerminalToolbarProps) {
  const isRunning = status === "ready" || status === "booting" || status === "paused";

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5">
      <div className="flex items-center gap-2.5">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="h-3 w-3 rounded-full bg-red-500/80" />
          <span className="h-3 w-3 rounded-full bg-yellow-500/80" />
          <span className="h-3 w-3 rounded-full bg-emerald-500/80" />
        </div>
        <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
          ArunX Linux Lab
        </span>
        <span className="rounded-full border border-[var(--border-subtle)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
          {status}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onClear}
          disabled={status !== "ready"}
          title="Clear Screen"
          aria-label="Clear Screen"
          className="rounded-md p-1.5 text-[var(--text-secondary)] transition hover:bg-white/5 hover:text-[var(--text-primary)] disabled:opacity-40"
        >
          <Eraser className="h-4 w-4" />
        </button>
        {status === "paused" ? (
          <button
            type="button"
            onClick={onResume}
            title="Resume VM"
            aria-label="Resume VM"
            className="rounded-md p-1.5 text-emerald-400 transition hover:bg-emerald-500/10"
          >
            <Play className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onPause}
            disabled={status !== "ready"}
            title="Pause VM"
            aria-label="Pause VM"
            className="rounded-md p-1.5 text-[var(--text-secondary)] transition hover:bg-white/5 hover:text-[var(--text-primary)] disabled:opacity-40"
          >
            <Pause className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          onClick={onSave}
          disabled={status !== "ready" && status !== "paused"}
          title="Save Session to IndexedDB"
          aria-label="Save Session"
          className="rounded-md p-1.5 text-[var(--text-secondary)] transition hover:bg-white/5 hover:text-[var(--text-primary)] disabled:opacity-40"
        >
          <Save className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onRestart}
          disabled={!isRunning}
          title="Restart VM"
          aria-label="Restart VM"
          className="rounded-md p-1.5 text-[var(--text-secondary)] transition hover:bg-white/5 hover:text-[var(--text-primary)] disabled:opacity-40"
        >
          <RotateCw className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onReset}
          disabled={!isRunning}
          title="Reset VM"
          aria-label="Reset VM"
          className="rounded-md p-1.5 text-[var(--text-secondary)] transition hover:bg-white/5 hover:text-[var(--text-primary)] disabled:opacity-40"
        >
          <Trash2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onShutdown}
          disabled={!isRunning}
          title="Shutdown VM"
          aria-label="Shutdown VM"
          className="rounded-md p-1.5 text-red-400 transition hover:bg-red-500/10 disabled:opacity-40"
        >
          <Power className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onToggleSettings}
          aria-pressed={showSettings}
          title="Terminal Settings"
          aria-label="Terminal Settings"
          className="rounded-md p-1.5 text-[var(--text-secondary)] transition hover:bg-white/5 hover:text-[var(--text-primary)]"
        >
          <Settings className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onToggleFullscreen}
          aria-pressed={isFullscreen}
          title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
          aria-label={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
          className="rounded-md p-1.5 text-[var(--text-secondary)] transition hover:bg-white/5 hover:text-[var(--text-primary)]"
        >
          {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}
