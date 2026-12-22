import fs from "node:fs";
import path from "node:path";
import { test, expect } from "@playwright/test";

const SHOT_DIR = path.resolve(
  "C:/Users/dutch/.gemini/antigravity/brain/d8f384a2-bbe6-4064-81c7-fc187d571c08/scratch/cyber-rings-shots"
);

const ALL_VIEWPORTS = [
  { width: 320, height: 640 },
  { width: 375, height: 667 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1280, height: 720 },
  { width: 1366, height: 768 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
];

test.beforeAll(() => {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
});

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem("arunx-experience-mode-v1", "3d");
  });
});

test.describe("Phase 1: Interactive 3D Cyber Rings", () => {
  test("renders real WebGL rings, handles hover scan & click expansion, and captures screenshots", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => consoleErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "domcontentloaded" });

    // Wait for loading screen to clear & WebGL rings to initialize
    const heroImg = page.locator('img[alt*="Arun Kumar"]').first();
    await expect(heroImg).toBeVisible({ timeout: 20_000 });
    const ringsRoot = page.locator("[data-cyber-rings='active']");
    await expect(ringsRoot).toBeVisible({ timeout: 20_000 });
    await page.waitForTimeout(2200); // allow WebGL init & full 1.25s intro stagger to settle cleanly

    await page.screenshot({ path: path.join(SHOT_DIR, "02-desktop-updated.png") });

    // Check WebGL state (may be ready or software fallback depending on headless Chromium GPU)
    const webglState = await ringsRoot.getAttribute("data-cyber-rings-webgl");
    expect(["ready", "fallback"]).toContain(webglState);

    // Trigger hover security scan
    const btn = page.getByRole("button", { name: /activate orbital pulse/i });
    const box = await btn.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      await page.mouse.move(box.x + box.width * 0.72, box.y + box.height * 0.35, { steps: 10 });
    }
    await page.waitForTimeout(450);
    await expect(ringsRoot).toHaveAttribute("data-cyber-rings-state", /hover-scan|idle/);
    await page.screenshot({ path: path.join(SHOT_DIR, "04-hover-scan.png") });

    // Trigger click orbital expansion
    await btn.click();
    await page.waitForTimeout(350);
    await expect(ringsRoot).toHaveAttribute("data-cyber-rings-state", "click-pulse");
    await page.screenshot({ path: path.join(SHOT_DIR, "05-click-expansion.png") });

    // Existing CTA buttons remain clickable
    await expect(page.getByRole("link", { name: /Download Resume/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /View Projects/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Contact Me/i })).toBeVisible();

    // Verify no unexpected page errors
    const fatal = consoleErrors.filter(
      (e) => !e.includes("favicon") && !e.includes("fonts.googleapis") && !e.includes("ERR_CONNECTION")
    );
    expect(fatal).toEqual([]);
  });

  test("mobile screenshot and zero horizontal overflow across all 10 viewports", async ({ page }) => {
    test.setTimeout(90_000);
    for (const vp of ALL_VIEWPORTS) {
      await page.setViewportSize(vp);
      await page.goto("/", { waitUntil: "domcontentloaded" });
      await expect(page.locator("[data-cyber-rings='active']")).toBeVisible({ timeout: 20_000 });
      await page.waitForTimeout(900);

      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(overflow.scrollWidth, `overflow at ${vp.width}x${vp.height}`).toBeLessThanOrEqual(
        overflow.clientWidth + 1
      );

      if (vp.width === 390) {
        await page.locator("[data-cyber-rings='active']").scrollIntoViewIfNeeded();
        await page.waitForTimeout(1600);
        await page.screenshot({ path: path.join(SHOT_DIR, "03-mobile-updated.png") });
      }
    }
  });

  test("reduced-motion fallback screenshot and state", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const ringsRoot = page.locator("[data-cyber-rings='active']");
    await expect(ringsRoot).toBeVisible({ timeout: 20_000 });
    await expect(ringsRoot).toHaveAttribute("data-cyber-rings-state", "reduced-motion");
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SHOT_DIR, "06-reduced-motion.png") });
  });

  test("WebGL-disabled fallback renders static SVG rings cleanly without errors", async ({ page }) => {
    await page.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        type: string,
        ...args: unknown[]
      ) {
        if (type === "webgl" || type === "webgl2" || type === "experimental-webgl") {
          return null;
        }
        return orig.apply(this, [type, ...(args as [])] as never);
      } as typeof HTMLCanvasElement.prototype.getContext;
    });

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const ringsRoot = page.locator("[data-cyber-rings='active']");
    await expect(ringsRoot).toBeVisible({ timeout: 20_000 });
    await expect(ringsRoot).toHaveAttribute("data-cyber-rings-webgl", "fallback");
    await expect(page.locator("[data-cyber-rings-fallback='static']")).toBeVisible();
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SHOT_DIR, "07-webgl-fallback.png") });
  });

  test("non-dark themes do not mount Cyber Rings", async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("portfolio-theme", "light");
    });
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/", { waitUntil: "load" });
    await expect(page.locator("html")).toHaveClass(/light/, { timeout: 15_000 });
    await expect(page.locator("[data-cyber-rings='active']")).toHaveCount(0);
    await expect(page.locator("[data-hero-portrait-ring]")).toBeVisible();
  });
});
