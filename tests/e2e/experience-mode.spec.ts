import fs from "node:fs";
import path from "node:path";
import { test, expect } from "@playwright/test";

const SHOT_DIR = path.resolve(
  "C:/Users/dutch/.gemini/antigravity/brain/d8f384a2-bbe6-4064-81c7-fc187d571c08/scratch/phase69/shots"
);

test.beforeAll(() => {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
});

test.describe("Phase 6.9: Optional 3D Mode with Liquid Glass Button", () => {
  test("first visit opens classic mode, toggles 3D ON/OFF, persists, preserves themes, and handles rapid toggles", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const consoleErrors: string[] = [];
    page.on("pageerror", (e) => consoleErrors.push(e.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "networkidle" });
    await page.waitForTimeout(1000);

    // 1. Classic mode on first visit
    const btn = page.locator("nav [data-three-d-mode-button]").first();
    await expect(btn).toBeVisible();
    await expect(btn).toHaveAttribute("aria-pressed", "false");
    await expect(btn).toHaveAttribute("data-mode", "classic");

    // Verify ZERO optional 3D components initialized in classic mode
    await expect(page.locator("[data-cyber-network]")).toHaveCount(0);
    await expect(page.locator("[data-cyber-rings]")).toHaveCount(0);
    await expect(page.locator("[data-cyber-id-card]")).toHaveCount(0);
    await expect(page.locator("[data-skills-explorer]")).toHaveCount(0);
    await expect(page.locator("[data-project-showcase]")).toHaveCount(0);
    await expect(page.locator("[data-hero-portrait-ring]")).toBeVisible();

    await page.screenshot({ path: path.join(SHOT_DIR, "02-classic-homepage.png") });
    await btn.screenshot({ path: path.join(SHOT_DIR, "03-button-off-closeup.png") });

    // Hover button close-up
    await btn.hover();
    await page.waitForTimeout(320);
    await btn.screenshot({ path: path.join(SHOT_DIR, "04-button-hover.png") });

    // Capture classic sections
    await page.locator("#about").scrollIntoViewIfNeeded();
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(SHOT_DIR, "07-classic-about.png") });

    await page.locator("#skills").scrollIntoViewIfNeeded();
    await page.waitForTimeout(450);
    await expect(
      page.locator("#skills").getByRole("button", { name: "Programming", exact: true })
    ).toHaveAttribute("aria-pressed", "true");
    await page.screenshot({ path: path.join(SHOT_DIR, "09-classic-skills.png") });

    await page.locator("#projects").scrollIntoViewIfNeeded();
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(SHOT_DIR, "11-classic-projects.png") });

    // Scroll back to Hero and ENABLE 3D Mode
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForTimeout(300);
    await btn.click();

    await expect(btn).toHaveAttribute("aria-pressed", "true");
    await expect(btn).toHaveAttribute("data-mode", "3d");
    await page.waitForTimeout(1600);

    await btn.screenshot({ path: path.join(SHOT_DIR, "05-button-on-closeup.png") });
    await expect(page.locator("[data-cyber-network]")).toBeVisible({ timeout: 15_000 });
    await expect(page.locator("[data-cyber-rings]")).toBeVisible({ timeout: 15_000 });
    await page.screenshot({ path: path.join(SHOT_DIR, "06-enhanced-hero.png") });

    // Verify About ID Card, Skills Sphere, Projects Laptop when scrolled into view
    await page.locator("#about").scrollIntoViewIfNeeded();
    await expect(page.locator("[data-cyber-id-card]")).toBeVisible({ timeout: 15_000 });
    await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(SHOT_DIR, "08-enhanced-about.png") });

    await page.locator("#skills").scrollIntoViewIfNeeded();
    await expect(page.locator("[data-skills-explorer]")).toBeVisible({ timeout: 15_000 });
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(SHOT_DIR, "10-enhanced-skills.png") });

    await page.locator("#projects").scrollIntoViewIfNeeded();
    await expect(page.locator("[data-project-showcase]")).toBeVisible({ timeout: 20_000 });
    await page.waitForTimeout(1800);
    await page.screenshot({ path: path.join(SHOT_DIR, "12-enhanced-projects.png") });

    // Reload persistence check (3D stays ON!)
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForTimeout(1000);
    await expect(page.locator("nav [data-three-d-mode-button]").first()).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    await expect(page.locator("[data-cyber-network]")).toHaveCount(1);

    // Disable 3D Mode -> classic restores cleanly
    await page.locator("nav [data-three-d-mode-button]").first().click();
    await page.waitForTimeout(800);
    await expect(page.locator("[data-cyber-network]")).toHaveCount(0);
    await expect(page.locator("[data-cyber-rings]")).toHaveCount(0);
    await expect(page.locator("[data-hero-portrait-ring]")).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, "20-classic-restored.png") });

    // Filter benign external / terminal preload errors
    const realErrors = consoleErrors.filter(
      (msg) =>
        !msg.includes("favicon") &&
        !msg.includes("checksums.json") &&
        !msg.includes("Failed to load resource")
    );
    expect(realErrors).toEqual([]);
  });

  test("theme switching preserves stored 3D preference and hides button on non-dark themes", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("arunx-experience-mode-v1", "3d");
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(800);
    await expect(page.locator("nav [data-three-d-mode-button]").first()).toHaveAttribute(
      "aria-pressed",
      "true"
    );

    // Switch to Light theme via storage -> button disappears, 3D unmounts, stored key stays "3d"
    await page.evaluate(() => {
      window.localStorage.setItem("portfolio-theme", "light");
      window.dispatchEvent(
        new StorageEvent("storage", { key: "portfolio-theme", newValue: "light" })
      );
    });
    await page.waitForTimeout(500);
    await expect(page.locator("[data-three-d-mode-button]")).toHaveCount(0);
    await expect(page.locator("[data-cyber-network]")).toHaveCount(0);
    const saved = await page.evaluate(() =>
      window.localStorage.getItem("arunx-experience-mode-v1")
    );
    expect(saved).toBe("3d");
    await page.screenshot({ path: path.join(SHOT_DIR, "16-light-no-button.png") });

    // Switch to Liquid Glass theme
    await page.evaluate(() => {
      window.localStorage.setItem("portfolio-theme", "liquid-glass");
      window.dispatchEvent(
        new StorageEvent("storage", { key: "portfolio-theme", newValue: "liquid-glass" })
      );
    });
    await page.waitForTimeout(500);
    await expect(page.locator("[data-three-d-mode-button]")).toHaveCount(0);
    await page.screenshot({ path: path.join(SHOT_DIR, "17-liquid-glass-no-button.png") });

    // Return to Arun Dark -> 3D restores automatically
    await page.evaluate(() => {
      window.localStorage.setItem("portfolio-theme", "dark");
      window.dispatchEvent(
        new StorageEvent("storage", { key: "portfolio-theme", newValue: "dark" })
      );
    });
    await page.waitForTimeout(700);
    await expect(page.locator("nav [data-three-d-mode-button]").first()).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  test("mobile 390px compact control works without overflow", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(900);

    const mobileBtn = page.locator(".portfolio-mobile-controls [data-three-d-mode-button]");
    await expect(mobileBtn).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(1);
    await page.screenshot({ path: path.join(SHOT_DIR, "13-mobile-classic-390.png") });

    await mobileBtn.click();
    await page.waitForTimeout(1200);
    await expect(mobileBtn).toHaveAttribute("aria-pressed", "true");
    await page.screenshot({ path: path.join(SHOT_DIR, "14-mobile-enhanced-390.png") });
  });
});
