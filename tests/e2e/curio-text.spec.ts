import { test, expect } from "@playwright/test";
import { waitForAppReady } from "../helpers/browser";

test("Curio animates portfolio copy while preserving navigation, form names and reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    localStorage.setItem("portfolio-theme", "colobus");
    localStorage.setItem("portfolio-visited", "true");
    localStorage.setItem("winter-mode", "false");
  });
  await page.goto("/");
  await waitForAppReady(page);
  await expect(page.locator("html")).toHaveClass(/colobus/);
  await expect(page.getByRole("heading", { name: "Arun Kumar" })).toBeVisible();
  for (const section of ["home", "about", "skills", "projects", "certifications", "resume", "contact"]) {
    expect(await page.locator(`#${section} .curio-copy`).count()).toBeGreaterThan(1);
  }
  const body = page.locator("#about .curio-copy[data-curio-variant='telegram']").first();
  await body.scrollIntoViewIfNeeded();
  await expect(body).toHaveAttribute("data-curio-playing", "true");
  await expect(page.getByRole("textbox", { name: "Name", exact: true })).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(body.locator(".curio-copy-unit").first()).toHaveCSS("animation-name", "none");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(2);
});
