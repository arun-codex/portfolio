"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";

const LinuxTerminal = dynamic(
  () => import("@/components/linux-terminal/LinuxTerminal").then((m) => m.LinuxTerminal),
  { ssr: false }
);

export default function TerminalEmbedPage() {
  useEffect(() => {
    document.documentElement.dataset.arunTerminal = "true";
    return () => {
      delete document.documentElement.dataset.arunTerminal;
    };
  }, []);

  return (
    <main className="min-h-screen bg-transparent p-2 md:p-4">
      <LinuxTerminal autoStart fallbackUntilReady themeOverride="arun-terminal" />
    </main>
  );
}
