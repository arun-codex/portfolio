import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ScrambleText } from "@/components/ui/ScrambleText";

const headline = "Cybersecurity Student & Developer";
const mediaQuery = (matches: boolean): MediaQueryList => ({
  matches,
  media: "(prefers-reduced-motion: reduce)",
  onchange: null,
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
  addListener: vi.fn(),
  removeListener: vi.fn(),
  dispatchEvent: vi.fn(),
});

describe("Hero subtitle character scramble", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    vi.spyOn(window, "matchMedia").mockImplementation(() => mediaQuery(false));
    vi.spyOn(Math, "random").mockReturnValue(0);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("retains the real heading, scrambles once and settles without changing its accessible name", () => {
    const { container } = render(<h2><ScrambleText text={headline} /></h2>);
    const heading = screen.getByRole("heading", { name: headline });
    expect(heading).toHaveTextContent(headline);
    expect(container.querySelector('[aria-hidden="true"]')).toBeNull();

    act(() => vi.advanceTimersByTime(800));
    const overlay = container.querySelector('[aria-hidden="true"]');
    expect(overlay).not.toBeNull();
    expect(overlay?.textContent).not.toBe(headline);
    expect(overlay).toHaveAttribute("data-glitch-text", overlay?.textContent);
    expect(screen.getByRole("heading", { name: headline })).toBe(heading);

    act(() => vi.advanceTimersByTime(2000));
    expect(container.querySelector('[aria-hidden="true"]')).toBeNull();
    expect(heading).toHaveTextContent(headline);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("does not animate when reduced motion is requested", () => {
    vi.mocked(window.matchMedia).mockReturnValue(mediaQuery(true));
    const { container } = render(<h2><ScrambleText text={headline} /></h2>);
    act(() => vi.advanceTimersByTime(3000));
    expect(container.querySelector('[aria-hidden="true"]')).toBeNull();
    expect(screen.getByRole("heading", { name: headline })).toBeVisible();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("clears the animation timer when unmounted", () => {
    const { unmount } = render(<ScrambleText text={headline} />);
    act(() => vi.advanceTimersByTime(800));
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
