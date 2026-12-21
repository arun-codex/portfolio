import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  CYBER_RING_COLORS,
  DEG_TO_RAD,
  INTERACTION_LIMITS,
  RING_CONFIGS,
  TIER_SETTINGS,
} from "@/components/three/cyber-rings/constants";
import { CyberRingsFallback } from "@/components/three/cyber-rings/CyberRingsFallback";
import { SecurityScan } from "@/components/three/cyber-rings/SecurityScan";
import { CyberRings } from "@/components/three/cyber-rings/CyberRings";
import {
  clamp,
  easeOutCubic,
  pulseEnvelope,
} from "@/components/three/cyber-rings/useCyberInteraction";

// Mock next/dynamic so WebGL canvas is not mounted inside jsdom unit tests
vi.mock("next/dynamic", () => ({
  default: () => {
    const MockCanvas = () => <div data-testid="mock-cyber-canvas" />;
    return MockCanvas;
  },
}));

describe("3D Cyber Rings configuration & math", () => {
  it("keeps all three orbital rings distinct and non-synchronized", () => {
    expect(RING_CONFIGS).toHaveLength(3);
    const periods = new Set(RING_CONFIGS.map((r) => r.rotationPeriodSec));
    expect(periods.size).toBe(3);

    expect(RING_CONFIGS[0].direction).toBe(-1); // clockwise
    expect(RING_CONFIGS[1].direction).toBe(1); // counterclockwise
    expect(RING_CONFIGS[2].direction).toBe(-1); // slow clockwise

    // Check expansion targets (~5%, ~8%, ~10%)
    expect(RING_CONFIGS[0].expansionScale).toBeCloseTo(1.05, 2);
    expect(RING_CONFIGS[1].expansionScale).toBeCloseTo(1.08, 2);
    expect(RING_CONFIGS[2].expansionScale).toBeCloseTo(1.1, 2);
  });

  it("keeps every ring outside the circular portrait radius on every viewport tier", () => {
    for (const [tier, cfg] of Object.entries(TIER_SETTINGS)) {
      RING_CONFIGS.forEach((ring, idx) => {
        const radius = cfg.ringRadii[idx];
        expect(radius, `${tier} ${ring.id} radius`).toBeGreaterThan(1.02);
        const projectedVertical = radius * Math.cos(ring.tiltXDeg * cfg.tiltScale * DEG_TO_RAD);
        expect(projectedVertical, `${tier} ${ring.id} vertical clearance`).toBeGreaterThan(1.01);
      });
    }
  });

  it("uses restrained portfolio palette and packet count limits", () => {
    expect(CYBER_RING_COLORS.primaryPurple).toBe("#8B5CF6");
    expect(CYBER_RING_COLORS.accentCyan).toBe("#22D3EE");
    expect(CYBER_RING_COLORS.darkBackground).toBe("#0B0F14");

    expect(TIER_SETTINGS.desktop.packetCount).toBeGreaterThanOrEqual(5);
    expect(TIER_SETTINGS.desktop.packetCount).toBeLessThanOrEqual(8);
    expect(TIER_SETTINGS.mobile.packetCount).toBeGreaterThanOrEqual(2);
    expect(TIER_SETTINGS.mobile.packetCount).toBeLessThanOrEqual(4);
    expect(INTERACTION_LIMITS.maxRotationXDeg).toBeLessThanOrEqual(10);
    expect(INTERACTION_LIMITS.maxRotationYDeg).toBeLessThanOrEqual(12);
  });

  it("computes smooth clamping, easing, and pulse envelope curves", () => {
    expect(clamp(5, -1, 1)).toBe(1);
    expect(clamp(-5, -1, 1)).toBe(-1);
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(1)).toBe(1);
    expect(pulseEnvelope(0)).toBe(0);
    expect(pulseEnvelope(0.25)).toBeCloseTo(1, 5);
    expect(pulseEnvelope(1)).toBeCloseTo(0, 5);
  });
});

describe("3D Cyber Rings fallback & accessibility", () => {
  beforeEach(() => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }),
    });
  });

  it("renders static SVG fallback hidden from screen readers", () => {
    const { container } = render(<CyberRingsFallback staticMode />);
    const svg = container.querySelector("svg");
    expect(svg).toBeInTheDocument();
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg?.querySelectorAll("ellipse")).toHaveLength(3);
  });

  it("suppresses SecurityScan animations when reducedMotion is enabled", () => {
    const { container } = render(<SecurityScan scanKey={1} pulseKey={1} reducedMotion />);
    expect(container.firstChild).toBeNull();
  });

  it("renders children untouched when disabled (other themes)", () => {
    const { container } = render(
      <CyberRings enabled={false} label="Activate orbital pulse">
        <div data-testid="portrait-child">Photo</div>
      </CyberRings>
    );
    expect(screen.getByTestId("portrait-child")).toBeInTheDocument();
    expect(container.querySelector("[data-cyber-rings]")).toBeNull();
  });

  it("falls back cleanly when WebGL is unavailable and exposes an accessible control", () => {
    render(
      <CyberRings enabled label="Activate orbital pulse around Arun Kumar's profile photo">
        <div data-testid="portrait-child">Photo</div>
      </CyberRings>
    );
    expect(screen.getByTestId("portrait-child")).toBeInTheDocument();
    const btn = screen.getByRole("button", {
      name: /activate orbital pulse around arun kumar/i,
    });
    expect(btn).toBeInTheDocument();

    // Clicking should not throw or navigate
    fireEvent.click(btn);
    expect(btn).toBeInTheDocument();
  });

  it("honors prefers-reduced-motion", async () => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: (query: string) => ({
        matches: query.includes("prefers-reduced-motion"),
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }),
    });

    const { container } = render(
      <CyberRings enabled label="Activate orbital pulse">
        <div>Photo</div>
      </CyberRings>
    );
    const root = container.querySelector("[data-cyber-rings]");
    await waitFor(() => {
      expect(root).toHaveAttribute("data-cyber-rings-state", "reduced-motion");
    });
  });
});
