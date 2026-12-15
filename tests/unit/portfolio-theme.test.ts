import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it, expect, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { getStoredTheme, setStoredTheme } from "@/lib/utils";
import { useTheme, type Theme } from "@/hooks/useTheme";

describe("Main Portfolio Theme Engine", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = "";
  });

  it("stores and retrieves liquid-glass theme in localStorage", () => {
    setStoredTheme("liquid-glass");
    expect(getStoredTheme()).toBe("liquid-glass");
  });

  it("applies liquid-glass class to document.documentElement when selected", () => {
    const { result } = renderHook(() => useTheme());

    act(() => {
      result.current.setTheme("liquid-glass");
    });

    expect(result.current.theme).toBe("liquid-glass");
    expect(document.documentElement.classList.contains("liquid-glass")).toBe(true);
    expect(localStorage.getItem("portfolio-theme")).toBe("liquid-glass");
  });

  it("cycles correctly through all 6 themes including liquid-glass", () => {
    const { result } = renderHook(() => useTheme());
    const expectedOrder: Theme[] = ["dark", "light", "cyberpunk", "terminal", "colobus", "liquid-glass"];

    let current = result.current.theme;
    for (let i = 0; i < expectedOrder.length; i++) {
      act(() => {
        result.current.cycleTheme();
      });
      const nextExpected = expectedOrder[(expectedOrder.indexOf(current) + 1) % expectedOrder.length];
      expect(result.current.theme).toBe(nextExpected);
      current = nextExpected;
    }
  });
});

describe("Original portfolio palette", () => {
  it("uses the original dark and light theme colors for the new page layouts", () => {
    const root = readFileSync(resolve(process.cwd(), "src/app/globals.css"), "utf8");
    const layouts = readFileSync(resolve(process.cwd(), "src/app/portfolio-v2.css"), "utf8");
    expect(root.match(/:root\s*\{([^}]+)\}/)?.[1]).toContain("--accent-primary: #8B5CF6;");
    expect(root.match(/\.light\s*\{([^}]+)\}/)?.[1]).toContain("--accent-primary: #7C3AED;");
    expect(root.match(/:root\s*\{([^}]+)\}/)?.[1]).toContain("--accent-secondary: #06B6D4;");
    expect(root.match(/\.light\s*\{([^}]+)\}/)?.[1]).toContain("--accent-secondary: #0891B2;");
    expect(layouts).not.toMatch(/--(?:accent|bg|text|border)-[\w-]+\s*:/);
  });
});
