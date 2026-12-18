import { createV86Config, V86_ASSET_PATHS } from "./configuration";

export type VMStatus =
  | "idle"
  | "downloading"
  | "booting"
  | "ready"
  | "paused"
  | "error"
  | "stopped";

export interface V86Instance {
  add_listener: (event: string, callback: (data: unknown) => void) => void;
  remove_listener?: (event: string, callback: (data: unknown) => void) => void;
  serial0_send: (data: string) => void;
  restart: () => void;
  run: () => void;
  stop: () => Promise<void> | void;
  destroy: () => Promise<void> | void;
  save_state: () => Promise<ArrayBuffer>;
}

export interface EmulatorCallbacks {
  onOutput: (chunk: string) => void;
  onStatusChange: (status: VMStatus) => void;
  onProgress?: (loaded: number, total: number) => void;
  onError?: (error: Error) => void;
}

interface ChecksumManifest {
  version: string;
  v86Version: string;
  files: Record<string, { size: number; sha256: string }>;
}

async function computeSha256Hex(buffer: ArrayBuffer): Promise<string> {
  const hashBuffer = await crypto.subtle.digest("SHA-256", buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function fetchVerifiedAsset(
  url: string,
  expectedSha256: string | undefined,
  signal: AbortSignal,
  onChunk: (bytes: number) => void
): Promise<ArrayBuffer> {
  const response = await fetch(url, { signal, cache: "force-cache" });
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url} (HTTP ${response.status})`);
  }

  let buffer: ArrayBuffer;
  if (response.body) {
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let totalLen = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        totalLen += value.byteLength;
        onChunk(value.byteLength);
      }
    }

    const merged = new Uint8Array(totalLen);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }
    buffer = merged.buffer;
  } else {
    buffer = await response.arrayBuffer();
    onChunk(buffer.byteLength);
  }

  if (expectedSha256 && typeof crypto !== "undefined" && crypto.subtle) {
    const actualSha256 = await computeSha256Hex(buffer);
    if (actualSha256 !== expectedSha256.toLowerCase()) {
      throw new Error(`Checksum mismatch for ${url}`);
    }
  }

  return buffer;
}

export async function verifyAssetChecksums(signal?: AbortSignal): Promise<ChecksumManifest | null> {
  try {
    const res = await fetch(V86_ASSET_PATHS.checksums, { cache: "no-cache", signal });
    if (!res.ok) return null;
    const data = (await res.json()) as ChecksumManifest;
    return data && typeof data.files === "object" ? data : null;
  } catch {
    return null;
  }
}

function loadV86Script(url: string): Promise<new (config: ReturnType<typeof createV86Config>) => V86Instance> {
  return new Promise((resolve, reject) => {
    const win = window as unknown as {
      V86?: new (config: ReturnType<typeof createV86Config>) => V86Instance;
    };
    if (typeof win.V86 === "function") {
      resolve(win.V86);
      return;
    }

    const script = document.createElement("script");
    script.src = url;
    script.async = true;
    script.onload = () => {
      if (typeof win.V86 === "function") {
        resolve(win.V86);
      } else {
        reject(new Error("v86 runtime loaded but window.V86 was not initialized."));
      }
    };
    script.onerror = () => reject(new Error("Failed to load v86 runtime script."));
    document.head.appendChild(script);
  });
}

export async function createLinuxEmulator(
  callbacks: EmulatorCallbacks,
  initialState?: ArrayBuffer,
  signal?: AbortSignal
): Promise<V86Instance> {
  callbacks.onStatusChange("downloading");

  const abortController = new AbortController();
  if (signal) {
    signal.addEventListener("abort", () => abortController.abort(), { once: true });
  }

  const manifest = await verifyAssetChecksums(abortController.signal);
  if (abortController.signal.aborted) {
    throw new DOMException("Aborted", "AbortError");
  }
  const files = manifest?.files ?? {};
  const totalBytes = Object.values(files).reduce((sum, f) => sum + (f.size || 0), 0);
  let loadedBytes = 0;

  const trackProgress = (bytes: number) => {
    loadedBytes += bytes;
    callbacks.onProgress?.(loadedBytes, totalBytes || loadedBytes);
  };

  // Verify checksums & warm browser cache for all assets before starting WebAssembly VM
  const [, , biosBuffer, vgaBiosBuffer, kernelBuffer] = await Promise.all([
    fetchVerifiedAsset(V86_ASSET_PATHS.runtime, files["libv86.js"]?.sha256, abortController.signal, trackProgress),
    fetchVerifiedAsset(V86_ASSET_PATHS.wasm, files["v86.wasm"]?.sha256, abortController.signal, trackProgress),
    fetchVerifiedAsset(V86_ASSET_PATHS.seabios, files["seabios.bin"]?.sha256, abortController.signal, trackProgress),
    fetchVerifiedAsset(V86_ASSET_PATHS.vgabios, files["vgabios.bin"]?.sha256, abortController.signal, trackProgress),
    fetchVerifiedAsset(V86_ASSET_PATHS.kernel, files["linux-image.img"]?.sha256, abortController.signal, trackProgress),
  ]);

  const V86Constructor = await loadV86Script(V86_ASSET_PATHS.runtime);

  const config = createV86Config({
    biosBuffer,
    vgaBiosBuffer,
    kernelBuffer,
    initialState,
  });

  const emulator = new V86Constructor(config);

  emulator.add_listener("emulator-ready", () => {
    callbacks.onStatusChange("booting");
  });

  emulator.add_listener("serial0-output-byte", (byte: unknown) => {
    if (typeof byte === "number") {
      callbacks.onOutput(String.fromCharCode(byte));
    }
  });

  return emulator;
}
