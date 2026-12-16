import type { ITheme } from "@xterm/xterm";

export const LINUX_ASSET_VERSION = "1.0.0";

export const V86_ASSET_PATHS = {
  runtime: `/linux/libv86.js?v=${LINUX_ASSET_VERSION}`,
  wasm: `/linux/v86.wasm?v=${LINUX_ASSET_VERSION}`,
  seabios: `/linux/seabios.bin?v=${LINUX_ASSET_VERSION}`,
  vgabios: `/linux/vgabios.bin?v=${LINUX_ASSET_VERSION}`,
  kernel: `/linux/linux-image.img?v=${LINUX_ASSET_VERSION}`,
  checksums: `/linux/checksums.json?v=${LINUX_ASSET_VERSION}`,
} as const;

export const VM_MEMORY_BYTES = 128 * 1024 * 1024; // 128 MB
export const VM_VGA_MEMORY_BYTES = 2 * 1024 * 1024; // 2 MB
export const VM_BOOT_TIMEOUT_MS = 60_000;

export const DEFAULT_PROMPT = "guest@arunx:~$ ";
export const TERMINAL_WINDOW_TITLE = "ArunX Linux Lab";

export interface V86ConfigOptions {
  wasmPath?: string;
  biosBuffer?: ArrayBuffer;
  vgaBiosBuffer?: ArrayBuffer;
  kernelBuffer?: ArrayBuffer;
  biosUrl?: string;
  vgaBiosUrl?: string;
  kernelUrl?: string;
  memorySize?: number;
  vgaMemorySize?: number;
  initialState?: ArrayBuffer;
}

export function createV86Config(options: V86ConfigOptions = {}) {
  return {
    wasm_path: options.wasmPath ?? V86_ASSET_PATHS.wasm,
    memory_size: options.memorySize ?? VM_MEMORY_BYTES,
    vga_memory_size: options.vgaMemorySize ?? VM_VGA_MEMORY_BYTES,
    bios: options.biosBuffer
      ? { buffer: options.biosBuffer }
      : { url: options.biosUrl ?? V86_ASSET_PATHS.seabios },
    vga_bios: options.vgaBiosBuffer
      ? { buffer: options.vgaBiosBuffer }
      : { url: options.vgaBiosUrl ?? V86_ASSET_PATHS.vgabios },
    bzimage: options.kernelBuffer
      ? { buffer: options.kernelBuffer }
      : { url: options.kernelUrl ?? V86_ASSET_PATHS.kernel },
    cmdline: "tsc=reliable mitigations=off random.trust_cpu=on",
    autostart: true,
    disable_keyboard: true,
    disable_mouse: true,
    disable_speaker: true,
    // Security: explicitly disable guest network access
    network_relay_url: undefined,
    ...(options.initialState ? { initial_state: { buffer: options.initialState } } : {}),
  };
}

export const TERMINAL_THEMES: Record<string, ITheme> = {
  dark: {
    background: "#0B0F14",
    foreground: "#E5E7EB",
    cursor: "#8B5CF6",
    cursorAccent: "#0B0F14",
    selectionBackground: "rgba(139, 92, 246, 0.3)",
    black: "#1F2937",
    red: "#EF4444",
    green: "#10B981",
    yellow: "#F59E0B",
    blue: "#3B82F6",
    magenta: "#8B5CF6",
    cyan: "#06B6D4",
    white: "#E5E7EB",
  },
  light: {
    background: "#F8FAFC",
    foreground: "#0F172A",
    cursor: "#7C3AED",
    cursorAccent: "#F8FAFC",
    selectionBackground: "rgba(124, 58, 237, 0.2)",
    black: "#1E293B",
    red: "#DC2626",
    green: "#059669",
    yellow: "#D97706",
    blue: "#2563EB",
    magenta: "#7C3AED",
    cyan: "#0891B2",
    white: "#F1F5F9",
  },
  cyberpunk: {
    background: "#000000",
    foreground: "#00FF00",
    cursor: "#00FF00",
    cursorAccent: "#000000",
    selectionBackground: "rgba(0, 255, 0, 0.25)",
    black: "#000000",
    red: "#FF0055",
    green: "#00FF00",
    yellow: "#FFFF00",
    blue: "#00AAFF",
    magenta: "#FF00FF",
    cyan: "#00FFFF",
    white: "#FFFFFF",
  },
  colobus: {
    background: "#FFFDF9",
    foreground: "#1A1A1A",
    cursor: "#FB923C",
    cursorAccent: "#FFFDF9",
    selectionBackground: "rgba(251, 146, 60, 0.25)",
    black: "#1A1A1A",
    red: "#DC2626",
    green: "#16A34A",
    yellow: "#CA8A04",
    blue: "#2563EB",
    magenta: "#9333EA",
    cyan: "#0891B2",
    white: "#F3F4F6",
  },
  "liquid-glass": {
    background: "#07111E",
    foreground: "#E2F1FF",
    cursor: "#5DDCFF",
    cursorAccent: "#07111E",
    selectionBackground: "rgba(93, 220, 255, 0.25)",
    black: "#0F172A",
    red: "#F87171",
    green: "#34D399",
    yellow: "#FBBF24",
    blue: "#60A5FA",
    magenta: "#A78BFA",
    cyan: "#5DDCFF",
    white: "#F8FAFC",
  },
  "arun-terminal": {
    background: "#050807",
    foreground: "#E5E7EB",
    cursor: "#00FF88",
    cursorAccent: "#050807",
    selectionBackground: "rgba(0, 255, 136, 0.25)",
    black: "#050807",
    red: "#EF4444",
    green: "#00FF88",
    yellow: "#FACC15",
    blue: "#38BDF8",
    magenta: "#A78BFA",
    cyan: "#22D3EE",
    white: "#F8FAFC",
  },
};
