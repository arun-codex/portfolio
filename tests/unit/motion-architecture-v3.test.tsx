import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MOTION_DURATIONS_MS, MOTION_DURATIONS_S } from "@/lib/motion/durations";
import {
  QUALITY_PROFILES,
  createAdaptiveQualityMonitor,
  legacyLevelToQualityTier,
} from "@/lib/motion/performance";
import { EXPERIENCE_TRANSITION_MS } from "@/lib/experience-mode";
import { AssistantOrb } from "@/components/rive/AssistantOrb";
import { InteractiveStatus } from "@/components/rive/InteractiveStatus";
import { BorderBeam } from "@/components/motion/BorderBeam";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { ExperienceModeProvider } from "@/components/providers/ExperienceModeProvider";
import { ThreeDModeButton } from "@/components/ui/ThreeDModeButton";

describe("ARUNX 3D Mode 3.0 — Motion Architecture & Primitives", () => {
  it("defines consistent duration hierarchy across ms and s", () => {
    expect(MOTION_DURATIONS_MS.instant).toBeGreaterThanOrEqual(80);
    expect(MOTION_DURATIONS_MS.instant).toBeLessThanOrEqual(120);
    expect(MOTION_DURATIONS_MS.activation).toBeGreaterThanOrEqual(900);
    expect(MOTION_DURATIONS_MS.activation).toBeLessThanOrEqual(1400);
    expect(MOTION_DURATIONS_S.activation).toBeCloseTo(MOTION_DURATIONS_MS.activation / 1000);
    expect(EXPERIENCE_TRANSITION_MS.enabling).toBe(MOTION_DURATIONS_MS.activation);
  });

  it("supports ULTRA, HIGH, BALANCED, and LOW quality profiles", () => {
    expect(Object.keys(QUALITY_PROFILES)).toEqual(["ULTRA", "HIGH", "BALANCED", "LOW"]);
    expect(QUALITY_PROFILES.ULTRA.maxDpr).toBeGreaterThanOrEqual(QUALITY_PROFILES.HIGH.maxDpr);
    expect(QUALITY_PROFILES.HIGH.particleScale).toBeGreaterThan(QUALITY_PROFILES.BALANCED.particleScale);
    expect(QUALITY_PROFILES.LOW.enableCursorEffects).toBe(false);
    expect(QUALITY_PROFILES.LOW.enableSmoothScroll).toBe(false);
  });

  it("maps legacy quality levels and monitors sustained frame drops safely", () => {
    expect(legacyLevelToQualityTier("high")).toBe("HIGH");
    expect(legacyLevelToQualityTier("medium")).toBe("BALANCED");
    expect(legacyLevelToQualityTier("low")).toBe("LOW");
    expect(legacyLevelToQualityTier("static")).toBe("LOW");

    const monitor = createAdaptiveQualityMonitor("HIGH");
    expect(monitor.getTier()).toBe("HIGH");
    // Brief single slow frame should not oscillate quality
    expect(monitor.sample(0.05)).toBeNull();
    monitor.reset("BALANCED");
    expect(monitor.getTier()).toBe("BALANCED");
  });

  it("renders documented SVG fallbacks for Rive symbols without WebGL", () => {
    const { container } = render(
      <>
        <AssistantOrb state="processing" size={24} />
        <InteractiveStatus variant="delivery" state="success" size={24} />
        <InteractiveStatus variant="shield" state="idle" size={24} />
        <BorderBeam active={false} />
        <BorderBeam active={true} />
      </>
    );

    expect(container.querySelector("[data-rive-fallback='assistant-orb']")).toHaveAttribute(
      "data-orb-state",
      "processing"
    );
    expect(container.querySelector("[data-rive-fallback='contact-delivery']")).toHaveAttribute(
      "data-status-state",
      "success"
    );
    expect(container.querySelector("[data-rive-fallback='security-shield']")).toHaveAttribute(
      "data-status-state",
      "idle"
    );
    expect(container.querySelectorAll(".arunx-border-beam")).toHaveLength(1);
  });

  it("renders Option B Mini Pill 3D button with accessible attributes and compact mobile target", async () => {
    render(
      <ThemeProvider>
        <ExperienceModeProvider>
          <ThreeDModeButton compact />
        </ExperienceModeProvider>
      </ThemeProvider>
    );

    const btn = await screen.findByRole("button", { name: "3D Mode" });
    expect(btn).toHaveAttribute("aria-pressed", "false");
    expect(btn.className).toContain("min-h-[44px]");
    expect(btn.className).toContain("min-w-[44px]");
  });
});
