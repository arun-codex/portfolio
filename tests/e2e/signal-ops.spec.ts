import { test, expect } from "@playwright/test";
import { waitForAppReady } from "../helpers/browser";

for (const width of [390, 1440]) {
  test(`Signal Ops uses Arun's data and local console at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(() => {
      localStorage.setItem("portfolio-theme", "signal-ops");
      localStorage.setItem("portfolio-visited", "true");
      localStorage.setItem("winter-mode", "false");
    });
    await page.goto("/");
    await waitForAppReady(page);
    await expect(page.locator("html")).toHaveClass(/signal-ops/);
    await expect(page.getByRole("heading", { name: "Arun Kumar" })).toBeVisible();
    const console = page.getByRole("complementary", { name: "Interactive portfolio console" });
    await expect(console.getByRole("img", { name: "Profile photo of Arun Kumar" })).toBeVisible();
    await console.getByRole("button", { name: "contact" }).click();
    await expect(console.getByRole("log")).toContainText("arun.cyberx@gmail.com");
    await console.getByRole("textbox", { name: "Portfolio command" }).fill("projects");
    await console.getByRole("button", { name: "Run" }).click();
    await expect(console.getByRole("log")).toContainText("Cybersecurity Learning Journey");
    await expect(console.getByRole("link", { name: "Download résumé" })).toHaveAttribute("href", "/resume.pdf");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(2);
    await page.getByRole("button", { name: "Theme", exact: true }).click();
    await page.getByRole("button", { name: /Liquid Glass/ }).click();
    await expect(page.locator("html")).toHaveClass(/liquid-glass/);
    await expect(console).toHaveCount(0);
  });
}
