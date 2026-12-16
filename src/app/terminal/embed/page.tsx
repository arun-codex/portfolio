"use client";

import dynamic from "next/dynamic";

const LinuxTerminal = dynamic(
  () => import("@/components/linux-terminal/LinuxTerminal").then((m) => m.LinuxTerminal),
  { ssr: false }
);

export default function TerminalEmbedPage() {
  return (
    <main className="min-h-screen bg-transparent p-2 md:p-4">
      <LinuxTerminal />
    </main>
  );
}
