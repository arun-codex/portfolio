import { beforeEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  ALL_THEME_IDS,
  THEME_EXPERIENCE_REGISTRY,
  getThemeExperience,
} from "@/lib/experience/theme-registry";
import { getThemeTransitionGradient } from "@/lib/experience/theme-transitions";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { ExperienceModeProvider } from "@/components/providers/ExperienceModeProvider";
import { TerminalWorkstationConsole } from "@/components/three/themes/terminal/WorkstationScene";

describe("ARUNX 3D Experience 4.0 — Multi-Theme Registry & Native Terminal", () => {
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

    const transitionTypes = new Set(
      ALL_THEME_IDS.map((id) => THEME_EXPERIENCE_REGISTRY[id].transitionType)
    );
    const navStyles = new Set(
      ALL_THEME_IDS.map((id) => THEME_EXPERIENCE_REGISTRY[id].navStyle)
    );
    const buttonVariants = new Set(
      ALL_THEME_IDS.map((id) => THEME_EXPERIENCE_REGISTRY[id].buttonVariant)
    );

    expect(transitionTypes.size).toBe(6);
    expect(navStyles.size).toBe(6);
    expect(buttonVariants.size).toBe(6);

    for (const id of ALL_THEME_IDS) {
      expect(getThemeExperience(id).id).toBe(id);
      expect(getThemeTransitionGradient(id).length).toBeGreaterThan(20);
    }
  });

  it("runs allowlisted commands safely in the native TerminalWorkstationConsole", async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <ExperienceModeProvider>
          <TerminalWorkstationConsole />
        </ExperienceModeProvider>
      </ThemeProvider>
    );

    const input = screen.getByLabelText("Portfolio terminal command input");
    await user.type(input, "help{Enter}");
    expect(screen.getByText(/Available: help, whoami/i)).toBeInTheDocument();

    await user.type(input, "pwd{Enter}");
    expect(screen.getByText("/home/arun/portfolio")).toBeInTheDocument();

    await user.type(input, "unknowncmd{Enter}");
    expect(screen.getByText(/Command not found: unknowncmd/i)).toBeInTheDocument();
  });
});
