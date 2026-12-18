"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { VM_BOOT_TIMEOUT_MS } from "@/lib/terminal/configuration";
import {
  createLinuxEmulator,
  type V86Instance,
  type VMStatus,
} from "@/lib/terminal/emulator";
import { buildPortfolioInitScript } from "@/lib/terminal/portfolio-files";
import {
  deleteSession,
  hasSavedSession,
  loadSession,
  saveSession,
} from "@/lib/terminal/storage";

export interface UseLinuxVMOptions {
  onOutput: (chunk: string) => void;
}

export function useLinuxVM({ onOutput }: UseLinuxVMOptions) {
  const [status, setStatus] = useState<VMStatus>("idle");
  const [progress, setProgress] = useState<{ loaded: number; total: number }>({
    loaded: 0,
    total: 0,
  });
  const [error, setError] = useState<string | null>(null);
  const [hasSaved, setHasSaved] = useState(false);

  const vmRef = useRef<V86Instance | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const bootTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelledRef = useRef(false);
  const startingRef = useRef(false);
  const phaseRef = useRef<"booting" | "configuring" | "ready">("booting");
  const bootBufferRef = useRef("");

  const clearBootTimer = () => {
    if (bootTimerRef.current) {
      clearTimeout(bootTimerRef.current);
      bootTimerRef.current = null;
    }
  };

  useEffect(() => {
    cancelledRef.current = false;
    hasSavedSession().then(setHasSaved);
    return () => {
      cancelledRef.current = true;
      startingRef.current = false;
      clearBootTimer();
      abortRef.current?.abort();
      abortRef.current = null;
      if (vmRef.current) {
        Promise.resolve(vmRef.current.destroy()).catch(() => {});
        vmRef.current = null;
      }
    };
  }, []);

  const handleSerialOutput = useCallback(
    (chunk: string) => {
      if (phaseRef.current === "ready") {
        onOutput(chunk);
        return;
      }

      if (phaseRef.current === "booting") {
        onOutput(chunk);
        bootBufferRef.current = (bootBufferRef.current + chunk).slice(-512);
        if (
          bootBufferRef.current.includes("~% ") ||
          bootBufferRef.current.includes("~ #") ||
          bootBufferRef.current.includes("/ #")
        ) {
          phaseRef.current = "configuring";
          bootBufferRef.current = "";
          if (vmRef.current) {
            const script = buildPortfolioInitScript();
            const lines = script.split("\n");
            let idx = 0;
            const sendNextLine = () => {
              if (cancelledRef.current || !vmRef.current || idx >= lines.length) return;
              const line = lines[idx++];
              if (line) {
                vmRef.current.serial0_send(line + "\n");
              }
              if (idx < lines.length) {
                setTimeout(sendNextLine, 20);
              }
            };
            sendNextLine();
          }
        }
        return;
      }

      // Suppress noisy init script echo until the guest@arunx:~$ prompt appears
      bootBufferRef.current = (bootBufferRef.current + chunk).slice(-1024);
      const markerIdx = bootBufferRef.current.indexOf("guest@arunx:");
      if (markerIdx !== -1) {
        clearBootTimer();
        phaseRef.current = "ready";
        setStatus("ready");
        onOutput("\r\n" + bootBufferRef.current.slice(markerIdx));
        bootBufferRef.current = "";
      }
    },
    [onOutput]
  );

  const startVM = useCallback(
    async (restore = false) => {
      if (vmRef.current || startingRef.current) return;
      startingRef.current = true;
      cancelledRef.current = false;
      phaseRef.current = restore ? "ready" : "booting";
      bootBufferRef.current = "";
      setError(null);
      setProgress({ loaded: 0, total: 0 });

      const controller = new AbortController();
      abortRef.current = controller;
      const isStale = () =>
        cancelledRef.current || abortRef.current !== controller || controller.signal.aborted;

      clearBootTimer();
      bootTimerRef.current = setTimeout(() => {
        if (phaseRef.current !== "ready" && !isStale()) {
          cancelledRef.current = true;
          startingRef.current = false;
          controller.abort();
          if (vmRef.current) {
            Promise.resolve(vmRef.current.destroy()).catch(() => {});
            vmRef.current = null;
          }
          setError("Linux VM boot timed out. Click Start Linux to retry.");
          setStatus("error");
        }
      }, VM_BOOT_TIMEOUT_MS);

      try {
        let initialState: ArrayBuffer | undefined;
        if (restore) {
          const saved = await loadSession();
          if (saved) {
            initialState = saved.state;
          }
        }

        if (isStale()) return;

        const instance = await createLinuxEmulator(
          {
            onOutput: (chunk) => {
              if (!isStale()) handleSerialOutput(chunk);
            },
            onStatusChange: (next) => {
              if (!isStale()) setStatus(next);
            },
            onProgress: (loaded, total) => {
              if (!isStale()) setProgress({ loaded, total });
            },
            onError: (err) => {
              if (!isStale()) {
                startingRef.current = false;
                clearBootTimer();
                setError(err.message);
                setStatus("error");
              }
            },
          },
          initialState,
          controller.signal
        );

        if (isStale()) {
          await Promise.resolve(instance.destroy()).catch(() => {});
          return;
        }

        vmRef.current = instance;
        startingRef.current = false;
        if (restore) {
          clearBootTimer();
          setStatus("ready");
        }
      } catch (err) {
        if (isStale()) return;
        startingRef.current = false;
        clearBootTimer();
        const message =
          err instanceof Error ? err.message : "Failed to initialize Linux VM.";
        setError(message);
        setStatus("error");
      }
    },
    [handleSerialOutput]
  );

  const stopVM = useCallback(async () => {
    cancelledRef.current = true;
    startingRef.current = false;
    clearBootTimer();
    abortRef.current?.abort();
    abortRef.current = null;
    if (vmRef.current) {
      await Promise.resolve(vmRef.current.destroy()).catch(() => {});
      vmRef.current = null;
    }
    setStatus("stopped");
  }, []);

  const pauseVM = useCallback(async () => {
    if (!vmRef.current || status !== "ready") return;
    await Promise.resolve(vmRef.current.stop()).catch(() => {});
    setStatus("paused");
  }, [status]);

  const resumeVM = useCallback(() => {
    if (!vmRef.current || status !== "paused") return;
    vmRef.current.run();
    setStatus("ready");
  }, [status]);

  const restartVM = useCallback(() => {
    if (vmRef.current) {
      phaseRef.current = "booting";
      bootBufferRef.current = "";
      setStatus("booting");
      vmRef.current.restart();
    }
  }, []);

  const resetVM = useCallback(async () => {
    await stopVM();
    await deleteSession().catch(() => {});
    setHasSaved(false);
    await startVM(false);
  }, [startVM, stopVM]);

  const saveVM = useCallback(async () => {
    if (!vmRef.current) return;
    const state = await vmRef.current.save_state();
    await saveSession(state);
    setHasSaved(true);
  }, []);

  const deleteSavedVM = useCallback(async () => {
    await deleteSession();
    setHasSaved(false);
  }, []);

  const sendInput = useCallback((data: string) => {
    vmRef.current?.serial0_send(data);
  }, []);

  return {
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
  };
}
