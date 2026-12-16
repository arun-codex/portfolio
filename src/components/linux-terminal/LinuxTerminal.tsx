"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import "@xterm/xterm/css/xterm.css";
import { useThemeContext } from "@/components/providers/ThemeProvider";
import { useLinuxVM } from "@/hooks/useLinuxVM";
import { BootScreen } from "./BootScreen";
import { TerminalToolbar } from "./TerminalToolbar";
import { TerminalSettings } from "./TerminalSettings";
import { TerminalWindow } from "./TerminalWindow";
import { TerminalErrorBoundary } from "./TerminalErrorBoundary";

export function LinuxTerminal({
  autoStart = false,
  themeOverride,
}: {
  autoStart?: boolean;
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

  const handleOutput = useCallback((chunk: string) => {
    if (terminalApiRef.current) {
      terminalApiRef.current.write(chunk);
    } else {
      pendingOutputRef.current.push(chunk);
    }
  }, []);

  const startedRef = useRef(false);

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
    if (autoStart && !startedRef.current) {
      startedRef.current = true;
      startVM(false);
    }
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

  const showTerminal = status === "booting" || status === "ready" || status === "paused";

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

        {!showTerminal ? (
          <BootScreen
            status={status}
            progress={progress}
            error={error}
            hasSaved={hasSaved}
            onStart={startVM}
            onCancel={stopVM}
          />
        ) : (
          <>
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
          </>
        )}
      </div>
    </TerminalErrorBoundary>
  );
}
