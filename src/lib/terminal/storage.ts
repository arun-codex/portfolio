import { LINUX_ASSET_VERSION } from "./configuration";

const DB_NAME = "arunx-linux-lab";
const STORE_NAME = "sessions";
const SESSION_KEY = "guest-session";
const DB_VERSION = 1;

export interface StoredSession {
  version: string;
  savedAt: string;
  state: ArrayBuffer;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not supported in this browser."));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Failed to open IndexedDB."));
  });
}

export async function saveSession(state: ArrayBuffer): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const payload: StoredSession = {
      version: LINUX_ASSET_VERSION,
      savedAt: new Date().toISOString(),
      state,
    };

    const req = store.put(payload, SESSION_KEY);
    req.onsuccess = () => resolve();
    req.onerror = () => {
      const err = req.error;
      if (err?.name === "QuotaExceededError") {
        reject(new Error("Browser storage quota exceeded. Clear space and try again."));
      } else {
        reject(err ?? new Error("Failed to save Linux session."));
      }
    };
  });
}

export async function loadSession(): Promise<StoredSession | null> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(SESSION_KEY);

    req.onsuccess = () => {
      const result = req.result as StoredSession | undefined;
      if (!result) {
        resolve(null);
        return;
      }
      if (result.version !== LINUX_ASSET_VERSION || !(result.state instanceof ArrayBuffer)) {
        resolve(null);
        return;
      }
      resolve(result);
    };
    req.onerror = () => reject(req.error ?? new Error("Failed to load Linux session."));
  });
}

export async function deleteSession(): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(SESSION_KEY);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error ?? new Error("Failed to delete Linux session."));
  });
}

export async function hasSavedSession(): Promise<boolean> {
  try {
    const session = await loadSession();
    return session !== null;
  } catch {
    return false;
  }
}
