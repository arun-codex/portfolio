import { test, expect } from "@playwright/test";
import { waitForAppReady } from "../helpers/browser";

for (const width of [390, 820, 1440]) {
  test(`Liquid Glass at ${width}px uses transparent amber and smoke-gray glass and fits the viewport`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(() => {
      localStorage.setItem("portfolio-theme", "liquid-glass");
      localStorage.setItem("portfolio-visited", "true");
    });
    await page.goto("/");
    await waitForAppReady(page);
    await expect(page.locator("html")).toHaveClass(/liquid-glass/);
    await expect(page.getByRole("heading", { name: "Arun Kumar" })).toBeVisible();
    const palette = await page.evaluate(() => {
      const root = getComputedStyle(document.documentElement);
      return {
        background: root.getPropertyValue("--bg-primary").trim().toLowerCase(),
        accent: root.getPropertyValue("--accent-primary").trim().toLowerCase(),
        overflow: document.documentElement.scrollWidth - window.innerWidth,
      };
    });
    expect(palette.background).toBe("#eeeae5");
    expect(palette.accent).toBe("#853710");
    expect(palette.overflow).toBeLessThanOrEqual(2);
    await expect(page.getByRole("img", { name: "Profile photo of Arun Kumar" })).toBeVisible();
    await expect(page.locator(".liquid-hero-art")).toHaveCount(0);
    await expect(page.locator(".portfolio-hero-layout")).toHaveCSS("display", "grid");
    await expect(page.locator(".portfolio-hero-socials")).toBeVisible();
    await expect(page.locator(".portfolio-hero-content")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    const resume = page.locator("#home .liquid-button--primary");
    await expect(resume).toHaveCSS("color", "rgb(57, 41, 33)");
    await expect(resume).toHaveCSS("border-radius", "999px");
    await expect(resume).toHaveAttribute("download", "");
    // Local interaction feedback must not alter the rest of the page.
    const rest = await resume.evaluate((el) => getComputedStyle(el).backgroundImage);
    await resume.hover();
    await expect(resume).toHaveCSS("color", "rgb(57, 41, 33)");
    const hovered = await resume.evaluate((el) => getComputedStyle(el).backgroundImage);
    expect(hovered).not.toBe(rest);
    await page.mouse.move(0, 0);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await expect(resume).toHaveCSS("color", "rgb(57, 41, 33)");
    const chrome = page.locator("[data-portfolio-navbar] > nav");
    await expect(chrome).toHaveCSS("background-color", "rgba(255, 255, 255, 0.28)");
    const card = page.locator("#about .glass").first();
    await expect(card).toHaveCSS("background-color", "rgba(250, 247, 243, 0.84)");
    await expect(card).toHaveCSS("backdrop-filter", "none");
    await card.scrollIntoViewIfNeeded();
    await expect(chrome).toHaveCSS("background-color", "rgba(250, 247, 243, 0.72)");
    await page.emulateMedia({ contrast: "more" });
    await expect(chrome).toHaveCSS("background-color", "rgb(255, 255, 255)");
    await expect(card).toHaveCSS("background-color", "rgb(250, 247, 243)");
    await page.emulateMedia({ contrast: "no-preference" });
    await card.hover();
    await expect(card).toHaveCSS("backdrop-filter", "none");
    await page.mouse.move(0, 0);
    await expect(card).toHaveCSS("backdrop-filter", "none");
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));

    if (width < 1024) {
      await page.getByRole("button", { name: "Open menu" }).click();
      await expect(page.locator(".portfolio-mobile-drawer")).toBeVisible();
      await page.getByRole("button", { name: "Close menu" }).click();
      await expect(page.locator(".portfolio-mobile-drawer")).not.toBeVisible();
    }
    await page.getByRole("button", { name: /open ask arun ai assistant/i }).click();
    await expect(page.getByRole("dialog", { name: /ask arun/i })).toBeVisible();
  });
}
