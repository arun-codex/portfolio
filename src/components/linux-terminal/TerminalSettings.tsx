"use client";

interface TerminalSettingsProps {
  fontSize: number;
  onFontSizeChange: (size: number) => void;
  hasSavedSession: boolean;
  onDeleteSavedSession: () => void;
}

export function TerminalSettings({
  fontSize,
  onFontSizeChange,
  hasSavedSession,
  onDeleteSavedSession,
}: TerminalSettingsProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-2.5 text-xs">
      <div className="flex items-center gap-3">
        <span className="text-[var(--text-secondary)]">Font Size:</span>
        <button
          type="button"
          onClick={() => onFontSizeChange(Math.max(11, fontSize - 1))}
          className="rounded border border-[var(--border-subtle)] px-2 py-0.5 text-[var(--text-primary)] hover:border-[var(--border-hover)]"
        >
          A-
        </button>
        <span className="font-mono text-[var(--text-primary)]">{fontSize}px</span>
        <button
          type="button"
          onClick={() => onFontSizeChange(Math.min(22, fontSize + 1))}
          className="rounded border border-[var(--border-subtle)] px-2 py-0.5 text-[var(--text-primary)] hover:border-[var(--border-hover)]"
        >
          A+
        </button>
      </div>

      {hasSavedSession && (
        <button
          type="button"
          onClick={onDeleteSavedSession}
          className="rounded border border-red-500/30 px-2.5 py-1 text-red-300 transition hover:bg-red-500/10"
        >
          Delete Saved Session
        </button>
      )}
    </div>
  );
}
