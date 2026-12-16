import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SignalConsole } from "@/components/themes/signal-ops/SignalConsole";
import { SignalOpsPortfolio } from "@/components/themes/signal-ops/SignalOpsPortfolio";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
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

  it("renders a standalone workspace with its own navigation, filters, and theme switch", () => {
    setStoredTheme("signal-ops");
    render(<ThemeProvider><SignalOpsPortfolio /></ThemeProvider>);
    expect(screen.getByRole("navigation", { name: "Signal Ops navigation" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: personal.name })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Weather UI Dashboard" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Security" }));
    expect(screen.queryByRole("heading", { name: "Weather UI Dashboard" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Cybersecurity Learning Journey" })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Theme"), { target: { value: "light" } });
    expect(document.documentElement).toHaveClass("light");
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
