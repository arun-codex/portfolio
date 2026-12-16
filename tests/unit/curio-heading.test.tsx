import { act, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CurioHeadingText } from "@/components/ui/CurioHeadingText";
import { SectionHeading } from "@/components/ui/SectionHeading";

const theme = vi.hoisted(() => ({ value: "colobus" }));
vi.mock("@/components/providers/ThemeProvider", () => ({
  useThemeContext: () => ({ theme: theme.value }),
}));

describe("Curio character headings", () => {
  it("keeps an accessible heading and splits only the visual characters into word groups", () => {
    theme.value = "colobus";
    const { container } = render(<SectionHeading title="// Skills" subtitle="Technical Skills & Toolkit" />);
    const heading = screen.getByRole("heading", { name: "Technical Skills & Toolkit" });
    expect(heading).toHaveAttribute("aria-label", "Technical Skills & Toolkit");
    expect(heading.textContent).toBe("Technical Skills & Toolkit");
    expect(container.querySelector(".curio-heading-text")).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelectorAll(".curio-heading-word")).toHaveLength(4);
    expect(container.querySelectorAll(".curio-heading-char")).toHaveLength(23);
  });

  it("does not split or animate other themes", () => {
    theme.value = "liquid-glass";
    const { container } = render(<SectionHeading title="// Projects" subtitle="Featured Projects" />);
    expect(screen.getByRole("heading", { name: "Featured Projects" })).toBeInTheDocument();
    expect(container.querySelector(".curio-heading-text")).toBeNull();
  });

  it("replays on re-entry, resets only on full exit and honors changing motion preferences", () => {
    theme.value = "colobus";
    let notify: IntersectionObserverCallback | undefined;
    const disconnect = vi.fn();
    const observe = vi.fn();
    class Observer {
      constructor(cb: IntersectionObserverCallback) { notify = cb; }
      observe = observe;
      disconnect = disconnect;
    }
    vi.stubGlobal("IntersectionObserver", Observer);
    const listeners: Array<() => void> = [];
    const preference = {
      matches: false, media: "(prefers-reduced-motion: reduce)", onchange: null,
      addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
      addEventListener: vi.fn((_type: string, callback: () => void) => listeners.push(callback)),
      removeEventListener: vi.fn(),
    };
    const media = vi.spyOn(window, "matchMedia").mockReturnValue(preference);
    const { container, unmount } = render(<h1 aria-label="Arun Kumar"><CurioHeadingText text="Arun Kumar" variant="rise" /></h1>);
    try {
      const root = container.querySelector(".curio-heading-text")!;
      const enter = (ratio: number, isIntersecting = ratio > 0) => act(() => {
        notify?.([{ intersectionRatio: ratio, isIntersecting } as IntersectionObserverEntry], {} as IntersectionObserver);
      });
      expect(observe).toHaveBeenCalledWith(root);
      expect(root).not.toHaveAttribute("data-curio-playing");
      enter(.1);
      expect(root).not.toHaveAttribute("data-curio-playing");
      enter(.5);
      expect(root).toHaveAttribute("data-curio-playing", "true");
      enter(.1);
      expect(root).toHaveAttribute("data-curio-playing", "true");
      enter(0);
      expect(root).not.toHaveAttribute("data-curio-playing");
      enter(.5);
      expect(root).toHaveAttribute("data-curio-playing");
      preference.matches = true;
      act(() => listeners.forEach(cb => cb()));
      expect(disconnect).toHaveBeenCalled();
      expect(root).not.toHaveAttribute("data-curio-playing");
    } finally { unmount(); media.mockRestore(); vi.unstubAllGlobals(); }
  });
});
