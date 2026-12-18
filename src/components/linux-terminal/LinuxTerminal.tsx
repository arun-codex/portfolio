"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import "@xterm/xterm/css/xterm.css";
import { useThemeContext } from "@/components/providers/ThemeProvider";
import { useLinuxVM } from "@/hooks/useLinuxVM";
import { useTerminal } from "@/hooks/useTerminal";
import { BootScreen } from "./BootScreen";
import { TerminalToolbar } from "./TerminalToolbar";
import { TerminalSettings } from "./TerminalSettings";
import { TerminalWindow } from "./TerminalWindow";
import { TerminalErrorBoundary } from "./TerminalErrorBoundary";

function InstantFallbackShell({
  status,
  progress,
  error,
  onRetry,
}: {
  status: string;
  progress: { loaded: number; total: number };
  error: string | null;
  onRetry: () => void;
}) {
  const { lines, execute, navigateHistory } = useTerminal();
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [lines]);

  const downloadPct =
    progress.total > 0
      ? Math.min(100, Math.round((progress.loaded / progress.total) * 100))
      : 0;
  const displayPct =
    status === "downloading"
      ? Math.min(85, Math.round(downloadPct * 0.85))
      : status === "booting"
      ? 92
      : 0;
  const loadedMb = (progress.loaded / (1024 * 1024)).toFixed(1);
  const totalMb =
    progress.total > 0 ? (progress.total / (1024 * 1024)).toFixed(1) : "12.0";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    execute(input);
    setInput("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setInput(navigateHistory("up"));
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setInput(navigateHistory("down"));
    }
  };

  return (
    <div className="flex h-[460px] flex-col bg-[#050807] font-mono text-xs text-white md:h-[540px]">
      <div className="border-b border-[#00ff88]/20 bg-[#0a100d] px-4 py-2 text-[11px]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[#00ff88] font-medium">
            {error
              ? `Real Linux error: ${error}`
              : status === "downloading"
              ? `Downloading real Linux OS (${loadedMb} / ${totalMb} MB) — ${displayPct}%`
              : `Booting real Linux kernel (guest@arunx)... ${displayPct}%`}
          </span>
          {error ? (
            <button
              type="button"
              onClick={onRetry}
              className="rounded border border-[#00ff88]/40 px-2 py-0.5 text-[#00ff88] hover:bg-[#00ff88]/10"
            >
              Retry Linux Boot
            </button>
          ) : (
            <span className="text-white/60">
              Instant shell active while VM boots
            </span>
          )}
        </div>
        {!error && (
          <div
            role="progressbar"
            aria-label="Linux VM loading progress"
            aria-valuenow={displayPct}
            aria-valuemin={0}
            aria-valuemax={100}
            className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10"
          >
            <div
              className="h-full rounded-full bg-[#00ff88] shadow-[0_0_8px_rgba(0,255,136,0.55)] transition-[width] duration-300"
              style={{ width: `${Math.max(4, displayPct)}%` }}
            />
          </div>
        )}
      </div>

      <div ref={scrollRef} className="flex-1 space-y-1 overflow-y-auto p-4 leading-relaxed">
        {lines.map((line, i) => (
          <pre
            key={i}
            className={
              line.type === "input"
                ? "whitespace-pre-wrap text-[#00ff88]"
                : line.type === "error"
                ? "whitespace-pre-wrap text-red-400"
                : "whitespace-pre-wrap text-white/85"
            }
          >
            {line.content}
          </pre>
        ))}
      </div>

      <div className="flex flex-wrap gap-1.5 border-t border-[#00ff88]/15 px-4 py-2">
        {["help", "about", "skills", "projects", "contact", "clear"].map((cmd) => (
          <button
            key={cmd}
            type="button"
            onClick={() => execute(cmd)}
            className="rounded border border-[#00ff88]/25 bg-black/50 px-2 py-0.5 text-[11px] text-[#00ff88]/90 hover:bg-[#00ff88]/15"
          >
            {cmd}
          </button>
        ))}
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-[#00ff88]/20 bg-black/60 px-4 py-2.5"
      >
        <span className="text-[#00ff88]">guest@arunx:~$</span>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="type 'help' while real Linux boots..."
          aria-label="Fallback terminal command input"
          className="flex-1 bg-transparent text-white outline-none placeholder:text-white/35"
        />
      </form>
    </div>
  );
}

export function LinuxTerminal({
  autoStart = false,
  fallbackUntilReady = false,
  themeOverride,
}: {
  autoStart?: boolean;
  fallbackUntilReady?: boolean;
  themeOverride?: string;
} = {}) {
  const { theme } = useThemeContext();
  const [fontSize, setFontSize] = useState(14);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const terminalApiRef = useRef<{
    write: (data: string) => void;
    clear: () => void;
    focus: () => void;
    getSelection: () => string;
  } | null>(null);
  const pendingOutputRef = useRef<string[]>([]);
  const startedRef = useRef(false);

  const handleOutput = useCallback((chunk: string) => {
    if (terminalApiRef.current) {
      terminalApiRef.current.write(chunk);
    } else {
      pendingOutputRef.current.push(chunk);
    }
  }, []);

  const {
    status,
    progress,
    error,
    hasSaved,
    startVM,
    stopVM,
    pauseVM,
    resumeVM,
    restartVM,
    resetVM,
    saveVM,
    deleteSavedVM,
    sendInput,
  } = useLinuxVM({ onOutput: handleOutput });

  useEffect(() => {
    if (!autoStart) return;
    if (!startedRef.current) {
      startedRef.current = true;
      startVM(false);
    }
    return () => {
      startedRef.current = false;
    };
  }, [autoStart, startVM]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3000);
  };

  const handleSave = async () => {
    try {
      await saveVM();
      showNotice("Session saved to browser IndexedDB.");
    } catch (err) {
      showNotice(err instanceof Error ? err.message : "Failed to save session.");
    }
  };

  const handleCopy = async () => {
    const sel = terminalApiRef.current?.getSelection() ?? "";
    if (!sel) return;
    await navigator.clipboard.writeText(sel).catch(() => {});
    showNotice("Copied selection to clipboard.");
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) sendInput(text);
      terminalApiRef.current?.focus();
    } catch {
      showNotice("Clipboard read denied by browser.");
    }
  };

  const isVmRunning = status === "booting" || status === "ready" || status === "paused";
  const isRealVisible = status === "ready" || status === "paused";

  return (
    <TerminalErrorBoundary>
      <div
        className={
          isFullscreen
            ? "fixed inset-0 z-[150] flex flex-col bg-[var(--bg-primary)]"
            : "overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-glass)] shadow-2xl backdrop-blur-md"
        }
      >
        <TerminalToolbar
          status={status}
          isFullscreen={isFullscreen}
          showSettings={showSettings}
          onClear={() => terminalApiRef.current?.clear()}
          onPause={pauseVM}
          onResume={resumeVM}
          onRestart={restartVM}
          onReset={resetVM}
          onShutdown={stopVM}
          onSave={handleSave}
          onToggleFullscreen={() => setIsFullscreen((prev) => !prev)}
          onToggleSettings={() => setShowSettings((prev) => !prev)}
        />

        {showSettings && (
          <TerminalSettings
            fontSize={fontSize}
            onFontSizeChange={setFontSize}
            hasSavedSession={hasSaved}
            onDeleteSavedSession={deleteSavedVM}
          />
        )}

        {notice && (
          <div className="border-b border-[var(--border-subtle)] bg-[var(--accent-primary-glow)] px-4 py-1.5 text-xs text-[var(--text-primary)]">
            {notice}
          </div>
        )}

        <div className="relative">
          {!isRealVisible &&
            (fallbackUntilReady ? (
              <InstantFallbackShell
                status={status}
                progress={progress}
                error={error}
                onRetry={() => startVM(false)}
              />
            ) : (
              <BootScreen
                status={status}
                progress={progress}
                error={error}
                hasSaved={hasSaved}
                onStart={startVM}
                onCancel={stopVM}
              />
            ))}

          {isVmRunning && (
            <div
              className={
                isRealVisible
                  ? "block"
                  : "pointer-events-none invisible absolute inset-0"
              }
            >
              <TerminalWindow
                fontSize={fontSize}
                themeKey={themeOverride ?? theme}
                onInput={sendInput}
                onTerminalReady={(api) => {
                  terminalApiRef.current = api;
                  if (pendingOutputRef.current.length > 0) {
                    api.write(pendingOutputRef.current.join(""));
                    pendingOutputRef.current = [];
                  }
                }}
              />
            </div>
          )}
        </div>

        {isRealVisible && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-[11px]">
            <button
              type="button"
              onClick={() => {
                sendInput("\t");
                terminalApiRef.current?.focus();
              }}
              className="rounded border border-[var(--border-subtle)] px-2 py-0.5 font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Tab
            </button>
            <button
              type="button"
              onClick={() => {
                sendInput("\x03");
                terminalApiRef.current?.focus();
              }}
              className="rounded border border-[var(--border-subtle)] px-2 py-0.5 font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Ctrl+C
            </button>
            <button
              type="button"
              onClick={() => {
                sendInput("\x1b");
                terminalApiRef.current?.focus();
              }}
              className="rounded border border-[var(--border-subtle)] px-2 py-0.5 font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Esc
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="rounded border border-[var(--border-subtle)] px-2 py-0.5 font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Copy
            </button>
            <button
              type="button"
              onClick={handlePaste}
              className="rounded border border-[var(--border-subtle)] px-2 py-0.5 font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Paste
            </button>
            <button
              type="button"
              onClick={() => terminalApiRef.current?.focus()}
              className="ml-auto rounded border border-[var(--border-subtle)] px-2 py-0.5 font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)] md:hidden"
            >
              Keyboard
            </button>
          </div>
        )}
      </div>
    </TerminalErrorBoundary>
  );
}
