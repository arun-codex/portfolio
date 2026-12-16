import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SignalConsole } from "@/components/ui/SignalConsole";
import { personal } from "@/data/personal";
import { useTheme } from "@/hooks/useTheme";
import { setStoredTheme } from "@/lib/utils";

describe("Signal Ops", () => {
  it("loads and isolates the seventh theme, then switches back", () => {
    setStoredTheme("signal-ops");
    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe("signal-ops");
    expect(document.documentElement).toHaveClass("signal-ops");
    act(() => result.current.setTheme("dark"));
    expect(document.documentElement).not.toHaveClass("signal-ops");
    localStorage.clear();
  });

  it("uses Arun's own details and supports the local command interface", () => {
    render(<SignalConsole />);
    expect(screen.getByText(personal.name)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: `Profile photo of ${personal.name}` })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Download résumé" })).toHaveAttribute("href", personal.resumeUrl);
    fireEvent.click(screen.getByRole("button", { name: "contact" }));
    expect(screen.getByRole("log")).toHaveTextContent(personal.email);
    const input = screen.getByRole("textbox", { name: "Portfolio command" });
    fireEvent.change(input, { target: { value: "help" } });
    fireEvent.click(screen.getByRole("button", { name: "Run" }));
    expect(screen.getByRole("log")).toHaveTextContent("Available commands:");
    fireEvent.click(screen.getByRole("button", { name: "clear" }));
    expect(screen.getByRole("log")).toBeEmptyDOMElement();
  });
});
