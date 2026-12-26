import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import {
  ExperienceModeProvider,
  useExperienceModeContext,
} from "@/components/providers/ExperienceModeProvider";
import { ThreeDModeButton } from "@/components/ui/ThreeDModeButton";
import { EXPERIENCE_MODE_STORAGE_KEY } from "@/lib/experience-mode";

function StateProbe() {
  const { preferredMode, is3DActive, is3DAvailable, transitionState } =
    useExperienceModeContext();
  return (
    <div data-testid="probe">
      {preferredMode}|{String(is3DActive)}|{String(is3DAvailable)}|{transitionState}
    </div>
  );
}

function renderControl() {
  return render(
    <ThemeProvider>
      <ExperienceModeProvider>
        <ThreeDModeButton />
        <StateProbe />
      </ExperienceModeProvider>
    </ThemeProvider>
  );
}

describe("Phase 6.9 — ThreeDModeButton & ExperienceModeProvider", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.className = "";
    vi.restoreAllMocks();
  });

  it("defaults to classic OFF on first visit without overwriting localStorage", async () => {
    renderControl();

    const btn = await screen.findByRole("button", { name: "3D Mode" });
    expect(btn).toHaveAttribute("aria-pressed", "false");
    expect(btn).toHaveAttribute("data-mode", "classic");
    expect(btn).toHaveAttribute("title", "Enable interactive 3D experience");
    expect(window.localStorage.getItem(EXPERIENCE_MODE_STORAGE_KEY)).toBeNull();
  });

  it("toggles 3D mode ON and OFF via click and persists preference", async () => {
    const user = userEvent.setup();
    renderControl();

    const btn = await screen.findByRole("button", { name: "3D Mode" });
    await user.click(btn);

    await waitFor(() => {
      expect(btn).toHaveAttribute("aria-pressed", "true");
      expect(btn).toHaveAttribute("data-mode", "3d");
    });
    expect(window.localStorage.getItem(EXPERIENCE_MODE_STORAGE_KEY)).toBe("3d");
    expect(btn).toHaveAttribute("title", "Return to original website");

    await user.click(btn);
    await waitFor(() => {
      expect(btn).toHaveAttribute("aria-pressed", "false");
      expect(btn).toHaveAttribute("data-mode", "classic");
    });
    expect(window.localStorage.getItem(EXPERIENCE_MODE_STORAGE_KEY)).toBe("classic");
  });

  it("restores saved '3d' preference on reload", async () => {
    window.localStorage.setItem(EXPERIENCE_MODE_STORAGE_KEY, "3d");
    renderControl();

    const btn = await screen.findByRole("button", { name: "3D Mode" });
    expect(btn).toHaveAttribute("aria-pressed", "true");
    expect(btn).toHaveAttribute("data-mode", "3d");
  });

  it("keeps the 3D button available on non-dark themes and preserves stored 3D preference", async () => {
    window.localStorage.setItem("portfolio-theme", "light");
    window.localStorage.setItem(EXPERIENCE_MODE_STORAGE_KEY, "3d");
    renderControl();

    await waitFor(() => {
      expect(screen.getByTestId("probe").textContent).toContain("3d|true|true");
    });
    const btn = await screen.findByRole("button", { name: "3D Mode" });
    expect(btn).toHaveAttribute("aria-pressed", "true");
    expect(btn).toHaveAttribute("data-theme-variant", "light");
    expect(window.localStorage.getItem(EXPERIENCE_MODE_STORAGE_KEY)).toBe("3d");
  });

  it("supports keyboard activation (Enter / Space) and cross-tab storage sync", async () => {
    const user = userEvent.setup();
    renderControl();

    const btn = await screen.findByRole("button", { name: "3D Mode" });
    btn.focus();
    await user.keyboard("{Enter}");
    await waitFor(() => expect(btn).toHaveAttribute("aria-pressed", "true"));

    await user.keyboard(" ");
    await waitFor(() => expect(btn).toHaveAttribute("aria-pressed", "false"));

    window.dispatchEvent(
      new StorageEvent("storage", {
        key: EXPERIENCE_MODE_STORAGE_KEY,
        newValue: "3d",
      })
    );
    await waitFor(() => expect(btn).toHaveAttribute("aria-pressed", "true"));
  });
});
