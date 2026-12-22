import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  EXPERIENCE_MODE_STORAGE_KEY,
  isValidExperienceMode,
  parseStoredExperienceMode,
  readStoredExperienceMode,
  writeStoredExperienceMode,
} from "@/lib/experience-mode";

describe("Phase 6.9 — experience-mode storage helpers", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it("validates only 'classic' and '3d' values", () => {
    expect(isValidExperienceMode("classic")).toBe(true);
    expect(isValidExperienceMode("3d")).toBe(true);
    expect(isValidExperienceMode("ultra")).toBe(false);
    expect(isValidExperienceMode(null)).toBe(false);
    expect(isValidExperienceMode(undefined)).toBe(false);
    expect(isValidExperienceMode(123)).toBe(false);
  });

  it("defaults missing or corrupted stored values to 'classic'", () => {
    expect(parseStoredExperienceMode(null)).toBe("classic");
    expect(parseStoredExperienceMode("")).toBe("classic");
    expect(parseStoredExperienceMode("broken")).toBe("classic");
    expect(parseStoredExperienceMode("3d")).toBe("3d");
    expect(readStoredExperienceMode()).toBe("classic");

    window.localStorage.setItem(EXPERIENCE_MODE_STORAGE_KEY, "garbage");
    expect(readStoredExperienceMode()).toBe("classic");
  });

  it("persists and reads explicit mode selections", () => {
    expect(writeStoredExperienceMode("3d")).toBe(true);
    expect(window.localStorage.getItem(EXPERIENCE_MODE_STORAGE_KEY)).toBe("3d");
    expect(readStoredExperienceMode()).toBe("3d");

    expect(writeStoredExperienceMode("classic")).toBe(true);
    expect(readStoredExperienceMode()).toBe("classic");
  });

  it("handles denied/unavailable localStorage without throwing", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });

    expect(() => readStoredExperienceMode()).not.toThrow();
    expect(readStoredExperienceMode()).toBe("classic");
    expect(() => writeStoredExperienceMode("3d")).not.toThrow();
    expect(writeStoredExperienceMode("3d")).toBe(false);
  });
});
