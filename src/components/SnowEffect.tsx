"use client";

export { WINTER_MODE_EVENT, WINTER_MODE_STORAGE_KEY } from "@/lib/winter/config";
import { WinterScene } from "@/components/winter/WinterScene";

/**
 * Backward-compatible entry point mounted in RootLayout.
 * Delegates to the lazy Winter Mode 2.0 scene orchestrator.
 */
export function SnowEffect() {
  return <WinterScene />;
}
