import { render, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LiquidGlassCursor } from "@/components/ui/LiquidGlassCursor";

function mediaPreferences(reducedMotion = false) {
  return vi.spyOn(window, "matchMedia").mockImplementation((media) => ({
    matches: media.includes("any-pointer") || (reducedMotion && media.includes("reduced-motion")),
    media,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

function mouseMove(target: Element, pointerType = "mouse") {
  const event = new MouseEvent("pointermove", { bubbles: true, clientX: 120, clientY: 140 });
  Object.defineProperty(event, "pointerType", { value: pointerType });
  fireEvent(target, event);
}

describe("LiquidGlassCursor component", () => {
  it("tracks the mouse, applies the distortion on hover and resets on leaving a link", () => {
    const media = mediaPreferences();
    const { container, getByRole, getByText, unmount } = render(
      <><LiquidGlassCursor enabled /><p>Content</p><a href="#home">Home</a></>,
    );
    try {
      const svg = container.querySelector("svg")!;
      const circle = svg.querySelector("circle")!;
      expect(svg).toHaveAttribute("aria-hidden", "true");
      mouseMove(getByText("Content"));
      expect(svg.style.opacity).toBe("1");
      expect(circle).not.toHaveAttribute("filter");
      mouseMove(getByRole("link"));
      expect(circle.getAttribute("filter")).toMatch(/^url\(#liquid-cursor-/);
      mouseMove(getByText("Content"));
      expect(circle).not.toHaveAttribute("filter");
      expect(circle).toHaveAttribute("r", "20");
      fireEvent.keyDown(window, { key: "Tab" });
      expect(svg.style.opacity).toBe("0");
      mouseMove(getByText("Content"), "touch");
      expect(svg.style.opacity).toBe("0");
    } finally {
      unmount();
      media.mockRestore();
    }
  });

  it("does not display motion for reduced-motion users or for other themes", () => {
    const media = mediaPreferences(true);
    const { container, rerender, unmount } = render(<LiquidGlassCursor enabled />);
    try {
      const svg = container.querySelector("svg")!;
      mouseMove(svg);
      expect(svg.style.opacity).toBe("0");
      rerender(<LiquidGlassCursor enabled={false} />);
      expect(container.querySelector("svg")).toBeNull();
    } finally {
      unmount();
      media.mockRestore();
    }
  });
});
