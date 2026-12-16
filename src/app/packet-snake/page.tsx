"use client";

import dynamic from "next/dynamic";

const PacketSnake = dynamic(
  () => import("@/components/games/packet-snake/PacketSnake").then((m) => m.PacketSnake),
  { ssr: false }
);

export default function PacketSnakePage() {
  return (
    <main className="min-h-screen bg-transparent p-2 md:p-4">
      <PacketSnake />
    </main>
  );
}
