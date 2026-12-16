import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ScrambleText } from "@/components/ui/ScrambleText";
import { Navbar } from "@/components/layout/Navbar";

vi.mock("@/hooks/useScrollSpy", () => ({ useScrollSpy: () => "home" }));

const brand = "arun@portfolio";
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

describe("Navbar brand character scramble", () => {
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

  it("retains the real brand, scrambles once and settles without changing its accessible name", () => {
    const { container } = render(<a href="#home" aria-label="Go to top"><ScrambleText text="arun" suffix="@portfolio" suffixColor="#555555" /></a>);
    const link = screen.getByRole("link", { name: "Go to top" });
    expect(link).toHaveTextContent(brand);
    expect(screen.getByText("@portfolio")).toHaveStyle({ color: "#555555" });
    expect(container.querySelector('[aria-hidden="true"]')).toBeNull();

    act(() => vi.advanceTimersByTime(800));
    const overlay = container.querySelector('[aria-hidden="true"]');
    expect(overlay).not.toBeNull();
    expect(overlay?.textContent).not.toBe(brand);
    expect(overlay).toHaveAttribute("data-glitch-text", overlay?.textContent);
    expect(screen.getByRole("link", { name: "Go to top" })).toBe(link);

    act(() => vi.advanceTimersByTime(2000));
    expect(container.querySelector('[aria-hidden="true"]')).toBeNull();
    expect(link).toHaveTextContent(brand);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("does not animate when reduced motion is requested", () => {
    vi.mocked(window.matchMedia).mockReturnValue(mediaQuery(true));
    const { container } = render(<a href="#home" aria-label="Go to top"><ScrambleText text="arun" suffix="@portfolio" suffixColor="#555555" /></a>);
    act(() => vi.advanceTimersByTime(3000));
    expect(container.querySelector('[aria-hidden="true"]')).toBeNull();
    expect(screen.getByRole("link", { name: "Go to top" })).toBeVisible();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("replays on every navbar link click without changing its home destination", () => {
    render(<Navbar />);
    const link = () => screen.getByRole("link", { name: "Go to top" });
    const overlay = () => link().querySelector("[data-glitch-text]");
    expect(link()).toHaveAttribute("href", "#home");

    act(() => vi.advanceTimersByTime(2100));
    expect(overlay()).toBeNull();

    fireEvent.click(link());
    act(() => vi.advanceTimersByTime(10));
    const first = overlay();
    expect(first).not.toBeNull();

    act(() => vi.advanceTimersByTime(300));
    fireEvent.click(link());
    act(() => vi.advanceTimersByTime(10));
    expect(overlay()).not.toBeNull();
    expect(overlay()).not.toBe(first);

    act(() => vi.advanceTimersByTime(1300));
    expect(overlay()).toBeNull();
    expect(link()).toHaveTextContent(brand);
    expect(link()).toHaveAttribute("href", "#home");

    fireEvent.click(link());
    act(() => vi.advanceTimersByTime(10));
    expect(overlay()).not.toBeNull();
  });

  it("does not replay on click with reduced motion enabled", () => {
    vi.mocked(window.matchMedia).mockReturnValue(mediaQuery(true));
    render(<Navbar />);
    const link = () => screen.getByRole("link", { name: "Go to top" });
    fireEvent.click(link());
    act(() => vi.advanceTimersByTime(2000));
    expect(link().querySelector("[data-glitch-text]")).toBeNull();
    expect(link()).toHaveTextContent(brand);
  });

  it("clears the animation timer when unmounted", () => {
    const { unmount } = render(<ScrambleText text="arun" suffix="@portfolio" />);
    act(() => vi.advanceTimersByTime(800));
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
