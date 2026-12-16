"use client";

import { Play, RotateCcw, ShieldCheck, Cpu } from "lucide-react";
import type { VMStatus } from "@/lib/terminal/emulator";

interface BootScreenProps {
  status: VMStatus;
  progress: { loaded: number; total: number };
  error: string | null;
  hasSaved: boolean;
  onStart: (restore?: boolean) => void;
  onCancel: () => void;
}

export function BootScreen({
  status,
  progress,
  error,
  hasSaved,
  onStart,
  onCancel,
}: BootScreenProps) {
  const pct =
    progress.total > 0
      ? Math.min(100, Math.round((progress.loaded / progress.total) * 100))
      : 0;

  return (
    <div className="flex min-h-[420px] flex-col items-center justify-center p-6 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--border-accent)] bg-[var(--accent-primary-glow)]">
        <Cpu className="h-7 w-7 text-[var(--accent-primary)]" />
      </div>

      <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
        ArunX Linux Lab
      </h2>
      <p className="mt-2 max-w-md text-sm text-[var(--text-secondary)]">
        Boot an isolated, browser-based Linux OS powered by WebAssembly &amp; v86.
        All commands run locally in your browser—no server shell or external network.
      </p>

      {error && (
        <div className="mt-4 max-w-md rounded-lg border border-red-500/40 bg-red-950/30 px-4 py-2.5 text-xs text-red-200">
          {error}
        </div>
      )}

      {(status === "downloading" || status === "booting") && (
        <div className="mt-6 w-full max-w-xs">
          <div className="mb-1.5 flex justify-between text-xs text-[var(--text-muted)]">
            <span>
              {status === "downloading" ? "Downloading Linux assets..." : "Booting kernel..."}
            </span>
            <span>{pct > 0 ? `${pct}%` : ""}</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full bg-[var(--accent-primary)] transition-all duration-200"
              style={{ width: `${status === "booting" ? 100 : Math.max(8, pct)}%` }}
            />
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="mt-4 text-xs text-[var(--text-muted)] underline hover:text-[var(--text-primary)]"
          >
            Cancel
          </button>
        </div>
      )}

      {(status === "idle" || status === "stopped" || status === "error") && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onStart(false)}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
          >
            <Play className="h-4 w-4" />
            Start Linux
          </button>

          {hasSaved && (
            <button
              type="button"
              onClick={() => onStart(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] transition hover:border-[var(--border-hover)]"
            >
              <RotateCcw className="h-4 w-4" />
              Restore Session
            </button>
          )}
        </div>
      )}

      <div className="mt-6 flex items-center gap-2 text-xs text-[var(--text-muted)]">
        <ShieldCheck className="h-4 w-4 text-[var(--accent-secondary)]" />
        <span>Isolated WebAssembly VM · Network Disabled · Non-root Guest</span>
      </div>
    </div>
  );
}
