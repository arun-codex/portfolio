import { test, expect } from "@playwright/test";
import { SITE_ORIGIN } from "../../src/data/site";
import { labNotes } from "../../src/data/learning";
import { personal } from "../../src/data/personal";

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


test("the hero headline has a bounded decorative glitch and respects reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const headline = page.getByRole("heading", { name: personal.headline, exact: true });
  await expect(headline).toBeVisible();
  await expect(headline).toHaveText(personal.headline);
  const layers = headline.locator(".portfolio-role-glitch-layers");
  await expect(layers).toHaveAttribute("aria-hidden", "true");
  const motion = await layers.evaluate((element) => {
    const style = getComputedStyle(element, "::before");
    return { name: style.animationName, count: style.animationIterationCount, duration: style.animationDuration };
  });
  expect(motion).toEqual({ name: "portfolio-glitch-upper", count: "2", duration: "2s" });
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await layers.evaluate((element) => getComputedStyle(element, "::before").animationName)).toBe("none");
  await expect(headline).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
});
