import { test, expect } from "@playwright/test";
import { SITE_ORIGIN } from "../../src/data/site";
import { labNotes } from "../../src/data/learning";

test("project filters and mobile source links remain usable", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/projects");
  await expect(page.getByRole("heading", { name: "Projects", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "View CyberTube on GitHub" })).toHaveAttribute("href", "https://github.com/arun-codex/CyberTube");
  await page.getByRole("button", { name: "Security", exact: true }).click();
  await expect(page.getByRole("button", { name: "Security", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("heading", { name: "CyberTube", exact: true })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Cybersecurity Learning Journey", exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
});

test("public content routes have their own canonical, and work without JavaScript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  try {
    await page.goto(`${baseURL}/labs`);
    await expect(page.getByRole("heading", { name: "SOC labs & learning notes" })).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${SITE_ORIGIN}/labs`);
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
    for (const note of labNotes) await expect(page.getByRole("heading", { name: note.title, exact: true })).toBeVisible();
    await page.getByRole("navigation").getByRole("link", { name: "Journey", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Cybersecurity learning journey" })).toBeVisible();
    await expect(page.getByText("Linux fundamentals — Day 8 in progress")).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${SITE_ORIGIN}/journey`);
  } finally { await context.close(); }
});
