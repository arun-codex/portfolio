import { beforeEach, describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import {
  ALL_THEME_IDS,
  THEME_EXPERIENCE_REGISTRY,
  getThemeExperience,
} from "@/lib/experience/theme-registry";
import { getThemeTransitionGradient } from "@/lib/experience/theme-transitions";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { ExperienceModeProvider } from "@/components/providers/ExperienceModeProvider";
import { LegacyArunTerminalOverlay } from "@/components/terminal/LegacyArunTerminalOverlay";
import { CyberpunkPortraitScanner } from "@/components/three/themes/cyberpunk/CyberpunkPortraitScanner";

describe("ARUNX 3D 4.1 — Cyberpunk Scanner & Restored Arun Terminal", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("registers distinct configurations for all 6 themes", () => {
    expect(ALL_THEME_IDS).toEqual([
      "dark",
      "light",
      "cyberpunk",
      "colobus",
      "liquid-glass",
      "terminal",
    ]);

    for (const id of ALL_THEME_IDS) {
      expect(getThemeExperience(id).id).toBe(id);
      expect(THEME_EXPERIENCE_REGISTRY[id].name.length).toBeGreaterThan(2);
      expect(getThemeTransitionGradient(id).length).toBeGreaterThan(20);
    }
  });

  it("renders CyberpunkPortraitScanner only when enabled", () => {
    const { container, rerender } = render(
      <CyberpunkPortraitScanner enabled={false} label="Scan">
        <img alt="Profile" src="/images/profile.png" />
      </CyberpunkPortraitScanner>
    );
    expect(container.querySelector("[data-cyberpunk-scanner='active']")).toBeNull();

    rerender(
      <CyberpunkPortraitScanner enabled={true} label="Scan">
        <img alt="Profile" src="/images/profile.png" />
      </CyberpunkPortraitScanner>
    );
    expect(container.querySelector("[data-cyberpunk-scanner='active']")).not.toBeNull();
    expect(screen.getByRole("button", { name: "Scan" })).toBeInTheDocument();
  });

  it("mounts LegacyArunTerminalOverlay ONLY when theme is terminal", async () => {
    render(
      <ThemeProvider>
        <ExperienceModeProvider>
          <LegacyArunTerminalOverlay />
        </ExperienceModeProvider>
      </ThemeProvider>
    );
    expect(document.querySelector("[data-legacy-arun-terminal-overlay]")).toBeNull();

    window.localStorage.setItem("portfolio-theme", "terminal");
    render(
      <ThemeProvider>
        <ExperienceModeProvider>
          <LegacyArunTerminalOverlay />
        </ExperienceModeProvider>
      </ThemeProvider>
    );
    await waitFor(() => {
      expect(document.querySelector("[data-legacy-arun-terminal-overlay]")).not.toBeNull();
    });
  });
});
