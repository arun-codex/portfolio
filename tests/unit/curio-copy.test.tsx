import { act, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CurioText, curioRevealDelays } from "@/components/ui/CurioText";
import { Button } from "@/components/ui/Button";

const theme = vi.hoisted(() => ({ value: "colobus" }));
vi.mock("@/components/providers/ThemeProvider", () => ({
  useThemeContext: () => ({ theme: theme.value }),
}));

describe("Curio full portfolio text", () => {
  it("groups matching letters and reveals meaningful words before connectors", () => {
    const find = curioRevealDelays("Banana", "find");
    expect(find[1]).toBe(find[3]);
    expect(find[3]).toBe(find[5]);
    expect(find[1]).toBeLessThan(find[0]);
    const telegram = curioRevealDelays("The network is secure", "telegram");
    expect(telegram[1]).toBeLessThan(telegram[0]);
    expect(telegram[3]).toBeLessThan(telegram[2]);
  });

  it("keeps names intact on links and accessible form labels while animating characters", () => {
    theme.value = "colobus";
    const { container } = render(<><Button href="#projects">View Projects</Button><label htmlFor="name"><CurioText text="Name" variant="find" /></label><input id="name" /></>);
    expect(screen.getByRole("link", { name: "View Projects" })).toHaveAttribute("href", "#projects");
    expect(screen.getByRole("textbox", { name: "Name" })).toBeInTheDocument();
    expect(container.querySelector(".curio-copy-visual")).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelectorAll(".curio-copy-unit")).toHaveLength(16);
  });

  it("uses word reveals for long paragraphs, with plain text in other themes", () => {
    theme.value = "colobus";
    const text = "This long description uses gentle word reveals instead of a large number of individual animated characters.";
    const { container, rerender } = render(<p><CurioText text={text} /></p>);
    expect(container.querySelector(".curio-copy")).toHaveAttribute("data-curio-variant", "telegram");
    expect(container.querySelector(".curio-copy-visual")?.textContent).toBe(text);
    expect(container.querySelectorAll(".curio-copy-unit")).toHaveLength(text.split(" ").length);
    theme.value = "dark";
    rerender(<p><CurioText text={text} /></p>);
    expect(container.querySelector(".curio-copy")).toBeNull();
    expect(container.textContent).toBe(text);
  });

  it("uses one shared observer and replays after a full exit", () => {
    theme.value = "colobus";
    let callback: IntersectionObserverCallback;
    const disconnect = vi.fn(), observe = vi.fn(), unobserve = vi.fn(), construct = vi.fn();
    class Observer {
      constructor(cb: IntersectionObserverCallback) { callback = cb; construct(); }
      observe = observe;
      unobserve = unobserve;
      disconnect = disconnect;
    }
    vi.stubGlobal("IntersectionObserver", Observer);
    const { container, unmount } = render(<><CurioText text="First" /><CurioText text="Second" /></>);
    try {
      expect(construct).toHaveBeenCalledTimes(1);
      expect(observe).toHaveBeenCalledTimes(2);
      const [first, second] = container.querySelectorAll(".curio-copy");
      const change = (target: Element, ratio: number) => act(() => callback([{ target, intersectionRatio: ratio, isIntersecting: ratio > 0 } as IntersectionObserverEntry], {} as IntersectionObserver));
      change(first, 1);
      expect(first).toHaveAttribute("data-curio-playing");
      expect(second).not.toHaveAttribute("data-curio-playing");
      change(first, .1);
      expect(first).toHaveAttribute("data-curio-playing");
      change(first, 0);
      expect(first).not.toHaveAttribute("data-curio-playing");
      change(first, 1);
      expect(first).toHaveAttribute("data-curio-playing");
    } finally { unmount(); vi.unstubAllGlobals(); }
    expect(disconnect).toHaveBeenCalledTimes(1);
  });
});
