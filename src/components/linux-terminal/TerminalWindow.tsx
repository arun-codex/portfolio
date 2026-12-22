"use client";

import { useEffect, useRef } from "react";
import type { Terminal as XTermType } from "@xterm/xterm";
import type { FitAddon as FitAddonType } from "@xterm/addon-fit";
import { TERMINAL_THEMES } from "@/lib/terminal/configuration";

interface TerminalWindowProps {
  fontSize: number;
  themeKey: string;
  onInput: (data: string) => void;
  onTerminalReady: (api: {
    write: (data: string) => void;
    clear: () => void;
    focus: () => void;
    getSelection: () => string;
  }) => void;
}

export function TerminalWindow({
  fontSize,
  themeKey,
  onInput,
  onTerminalReady,
}: TerminalWindowProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const termRef = useRef<XTermType | null>(null);
  const fitRef = useRef<FitAddonType | null>(null);
  const onInputRef = useRef(onInput);
  const onReadyRef = useRef(onTerminalReady);
  const initialFontSizeRef = useRef(fontSize);
  const initialThemeKeyRef = useRef(themeKey);

  useEffect(() => {
    onInputRef.current = onInput;
    onReadyRef.current = onTerminalReady;
  }, [onInput, onTerminalReady]);

  useEffect(() => {
    let disposed = false;
    let resizeObserver: ResizeObserver | null = null;

    async function init() {
      if (!containerRef.current) return;

      const [{ Terminal }, { FitAddon }] = await Promise.all([
        import("@xterm/xterm"),
        import("@xterm/addon-fit"),
      ]);

      if (disposed || !containerRef.current) return;

      const term = new Terminal({
        cursorBlink: true,
        fontSize: initialFontSizeRef.current,
        fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
        scrollback: 2000,
        theme: TERMINAL_THEMES[initialThemeKeyRef.current] ?? TERMINAL_THEMES.dark,
        allowProposedApi: true,
      });

      const fitAddon = new FitAddon();
      term.loadAddon(fitAddon);
      term.open(containerRef.current);
      fitAddon.fit();
      let canAutoFocus = true;
      try {
        canAutoFocus =
          !window.frameElement ||
          window.getComputedStyle(window.frameElement).visibility !== "hidden";
      } catch {
        canAutoFocus = false;
      }
      if (canAutoFocus) {
        term.focus();
      }

      term.onData((data) => {
        onInputRef.current(data);
      });

      termRef.current = term;
      fitRef.current = fitAddon;

      onReadyRef.current({
        write: (data: string) => term.write(data),
        clear: () => term.clear(),
        focus: () => term.focus(),
        getSelection: () => term.getSelection(),
      });

      resizeObserver = new ResizeObserver(() => {
        try {
          fitAddon.fit();
        } catch {
          // Ignore resize errors during unmount
        }
      });
      resizeObserver.observe(containerRef.current);
    }

    init();

    return () => {
      disposed = true;
      resizeObserver?.disconnect();
      termRef.current?.dispose();
      termRef.current = null;
      fitRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (termRef.current) {
      termRef.current.options.fontSize = fontSize;
      fitRef.current?.fit();
    }
  }, [fontSize]);

  useEffect(() => {
    if (termRef.current) {
      termRef.current.options.theme =
        TERMINAL_THEMES[themeKey] ?? TERMINAL_THEMES.dark;
    }
  }, [themeKey]);

  return (
    <div
      ref={containerRef}
      onClick={() => termRef.current?.focus()}
      className="h-[460px] w-full overflow-hidden p-2 md:h-[540px]"
      aria-label="Linux Terminal"
    />
  );
}
