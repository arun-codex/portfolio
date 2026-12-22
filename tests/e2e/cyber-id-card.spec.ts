import fs from "node:fs";
import path from "node:path";
import { test, expect } from "@playwright/test";

const SHOT_DIR = path.resolve(
  "C:/Users/dutch/.gemini/antigravity/brain/d8f384a2-bbe6-4064-81c7-fc187d571c08/scratch/cyber-id-card-shots"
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

test.describe("Phase 3: Physics-Based Draggable 3D ID Card", () => {
  test("renders 3D ID card in About section, supports drag/release, flip, reset, and captures screenshots", async ({
    page,
  }) => {
    test.setTimeout(150_000);
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => consoleErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "domcontentloaded" });

    // Capture hero regression shot
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(SHOT_DIR, "17-hero-phase1-phase2.png") });

    // Scroll to About section to trigger lazy initialization
    await page.locator("#about").scrollIntoViewIfNeeded();
    const cardRoot = page.locator("[data-cyber-id-card='active']");
    await expect(cardRoot).toBeVisible({ timeout: 25_000 });
    await page.waitForTimeout(3000); // allow font/photo texture gen & WebGL init

    await page.screenshot({ path: path.join(SHOT_DIR, "02-about-desktop-front.png") });

    const webgl = await cardRoot.getAttribute("data-cyber-id-card-webgl");
    const quality = await cardRoot.getAttribute("data-cyber-id-card-quality");
    const drawCalls = await cardRoot.getAttribute("data-cyber-id-card-draw-calls");
    console.log("ID_CARD_META:", JSON.stringify({ webgl, quality, drawCalls }));

    // Drag left & right on canvas host (if WebGL active)
    const host = page.locator("[data-id-card-canvas-host='true']");
    if (webgl === "ready" && (await host.isVisible())) {
      const box = await host.boundingBox();
      if (box) {
        const cx = box.x + box.width / 2;
        const cy = box.y + box.height * 0.56;

        // Drag left
        await page.mouse.move(cx, cy);
        await page.mouse.down();
        await page.mouse.move(cx - 120, cy + 12, { steps: 10 });
        await page.waitForTimeout(250);
        await page.screenshot({ path: path.join(SHOT_DIR, "05-card-dragged-left.png") });
        await page.mouse.up();
        await page.waitForTimeout(250);
        await page.screenshot({ path: path.join(SHOT_DIR, "08-card-swinging.png") });

        // Drag right
        await page.mouse.move(cx, cy);
        await page.mouse.down();
        await page.mouse.move(cx + 120, cy + 15, { steps: 10 });
        await page.waitForTimeout(250);
        await page.screenshot({ path: path.join(SHOT_DIR, "06-card-dragged-right.png") });
        await page.mouse.up();
        await page.waitForTimeout(500);

        // Confirm dragging did NOT flip the card
        await expect(cardRoot).toHaveAttribute("data-cyber-id-card-flipped", "false");
      }
    }

    // Flip to back via accessible button -> verify QR code side
    await page.getByRole("button", { name: /Flip Card/i }).click();
    await expect(cardRoot).toHaveAttribute("data-cyber-id-card-flipped", "true");
    await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(SHOT_DIR, "04-card-rear-qr.png") });

    // Flip back to front
    await page.getByRole("button", { name: /Show Front/i }).click();
    await expect(cardRoot).toHaveAttribute("data-cyber-id-card-flipped", "false");
    await page.waitForTimeout(1000);

    // Reset button
    const resetBtn = page.getByRole("button", { name: /Reset/i });
    await expect(resetBtn).toBeVisible();
    await resetBtn.click();
    await page.waitForTimeout(500);

    const fatal = consoleErrors.filter(
      (e) => !e.includes("favicon") && !e.includes("fonts.googleapis") && !e.includes("ERR_CONNECTION")
    );
    expect(fatal).toEqual([]);
  });

  test("responsive viewports have zero overflow and capture mobile/tablet front & rear", async ({
    page,
  }) => {
    test.setTimeout(150_000);
    for (const vp of ALL_VIEWPORTS) {
      await page.setViewportSize(vp);
      await page.goto("/", { waitUntil: "domcontentloaded" });
      await page.locator("#about").scrollIntoViewIfNeeded();
      await expect(page.locator("[data-cyber-id-card='active']")).toBeVisible({ timeout: 25_000 });
      await page.waitForTimeout(1000);

      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(overflow.scrollWidth, `overflow at ${vp.width}x${vp.height}`).toBeLessThanOrEqual(
        overflow.clientWidth + 1
      );

      if (vp.width === 390) {
        await page.locator("[data-cyber-id-card='active']").scrollIntoViewIfNeeded();
        await page.waitForTimeout(1200);
        await page.screenshot({ path: path.join(SHOT_DIR, "10-mobile-front.png") });
        await page.getByRole("button", { name: /Flip Card/i }).click();
        await page.waitForTimeout(1000);
        await page.screenshot({ path: path.join(SHOT_DIR, "11-mobile-rear.png") });
      }
      if (vp.width === 768) {
        await page.locator("[data-cyber-id-card='active']").scrollIntoViewIfNeeded();
        await page.waitForTimeout(1000);
        await page.screenshot({ path: path.join(SHOT_DIR, "12-tablet-layout.png") });
      }
    }
  });

  test("reduced-motion fallback renders static front & back cleanly", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.locator("#about").scrollIntoViewIfNeeded();
    const card = page.locator("[data-cyber-id-card='active']");
    await expect(card).toBeVisible({ timeout: 25_000 });
    await expect(card).toHaveAttribute("data-cyber-id-card-state", "reduced-motion");
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SHOT_DIR, "13-reduced-motion.png") });
  });

  test("WebGL-disabled renders static HTML fallback with QR code cleanly", async ({ page }) => {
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
    await page.locator("#about").scrollIntoViewIfNeeded();
    const card = page.locator("[data-cyber-id-card='active']");
    await expect(card).toBeVisible({ timeout: 25_000 });
    await expect(card).toHaveAttribute("data-cyber-id-card-webgl", "fallback");
    await page.getByRole("button", { name: /Flip Card/i }).click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SHOT_DIR, "14-webgl-fallback.png") });
  });

  test("Light theme leaves About section untouched with zero ID card mounted", async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("portfolio-theme", "light");
    });
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/", { waitUntil: "load" });
    await expect(page.locator("html")).toHaveClass(/light/, { timeout: 15_000 });
    await page.locator("#about").scrollIntoViewIfNeeded();
    await expect(page.locator("[data-cyber-id-card='active']")).toHaveCount(0);
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SHOT_DIR, "15-light-theme-about.png") });
  });
});
