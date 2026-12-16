import { test, expect } from "@playwright/test";
import { waitForAppReady } from "../helpers/browser";

for (const width of [390, 1440]) {
  test(`Duskline rooftop relay works at ${width}px and keeps portfolio navigation`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(() => {
      localStorage.setItem("portfolio-theme", "duskline");
      localStorage.setItem("portfolio-visited", "true");
      localStorage.setItem("winter-mode", "false");
    });
    await page.goto("/");
    await waitForAppReady(page);
    await expect(page.locator("html")).toHaveClass(/duskline/);
    await expect(page.getByRole("heading", { name: "Arun Kumar" })).toBeVisible();
    const relay = page.getByRole("region", { name: "Rooftop signal relay" });
    await expect(relay).toBeVisible();
    await expect(relay.getByRole("button", { name: "Central" })).toHaveAttribute("aria-pressed", "true");
    await relay.getByRole("button", { name: "West" }).click();
    await expect(relay.getByRole("button", { name: "West" })).toHaveAttribute("aria-pressed", "true");
    await relay.getByRole("button", { name: "Swing right" }).click();
    await relay.getByRole("button", { name: "Reset signal" }).click();
    await expect(relay.getByRole("button", { name: "Central" })).toHaveAttribute("aria-pressed", "true");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(relay.getByRole("button", { name: "Swing left" })).toBeDisabled();
    await relay.getByRole("button", { name: "East" }).click();
    await expect(relay.getByRole("button", { name: "East" })).toHaveAttribute("aria-pressed", "true");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(2);
    await expect(page.getByRole("link", { name: "Download Resume" }).first()).toHaveAttribute("download", "");
  });
}
