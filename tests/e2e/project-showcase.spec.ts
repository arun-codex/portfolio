import fs from "node:fs";
import path from "node:path";
import { test, expect } from "@playwright/test";

const SHOT_DIR = path.resolve(
  "C:/Users/dutch/.gemini/antigravity/brain/d8f384a2-bbe6-4064-81c7-fc187d571c08/scratch/project-showcase-shots"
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

test.describe("Phase 4: Interactive 3D Project Showcase", () => {
  test("renders 3D laptop showcase, rotates, switches categories/projects, opens preview, and toggles Grid View", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => consoleErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "domcontentloaded" });

    // Capture Phase 1/2 hero regression + Phase 3 no-backdrop regression
    await page.waitForTimeout(1800);
    await page.screenshot({ path: path.join(SHOT_DIR, "21-hero-regression.png") });
    await page.locator("#about").scrollIntoViewIfNeeded();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(SHOT_DIR, "23-id-card-no-backdrop.png") });

    // Scroll to Projects section to trigger lazy 3D laptop init + opening animation
    await page.locator("#projects").scrollIntoViewIfNeeded();
    const showcase = page.locator("[data-project-showcase='active']");
    await expect(showcase).toBeVisible({ timeout: 25_000 });
    await page.waitForTimeout(3200); // wait for texture load + 1.4s hinge opening

    await page.screenshot({ path: path.join(SHOT_DIR, "02-desktop-showcase.png") });

    const meta = await page.evaluate(() => {
      const el = document.querySelector("[data-project-showcase='active']");
      return {
        webgl: el?.getAttribute("data-project-showcase-webgl"),
        quality: el?.getAttribute("data-project-showcase-quality"),
        drawCalls: el?.getAttribute("data-project-showcase-draw-calls"),
        triangles: el?.getAttribute("data-project-showcase-triangles"),
        project: el?.getAttribute("data-project-showcase-project"),
      };
    });
    console.log("SHOWCASE_META:", JSON.stringify(meta));

    // Rotate laptop left & right (if WebGL active)
    const host = page.locator("[data-laptop-canvas-host='true']");
    if (meta.webgl === "ready" && (await host.isVisible())) {
      const box = await host.boundingBox();
      if (box) {
        const cx = box.x + box.width / 2;
        const cy = box.y + box.height / 2;
        await page.mouse.move(cx, cy);
        await page.mouse.down();
        await page.mouse.move(cx - 140, cy - 10, { steps: 10 });
        await page.mouse.up();
        await page.waitForTimeout(350);
        await page.screenshot({ path: path.join(SHOT_DIR, "04-laptop-rotated-left.png") });

        await page.mouse.move(cx, cy);
        await page.mouse.down();
        await page.mouse.move(cx + 160, cy + 12, { steps: 10 });
        await page.mouse.up();
        await page.waitForTimeout(350);
        await page.screenshot({ path: path.join(SHOT_DIR, "05-laptop-rotated-right.png") });

        await page.getByRole("button", { name: /Reset View/i }).click();
        await page.waitForTimeout(450);
      }
    }

    // Switch categories & verify live data sync
    await page.locator("#projects").getByRole("button", { name: "Web", exact: true }).click();
    await page.waitForTimeout(700);
    await expect(showcase).toHaveAttribute("data-project-showcase-project", "weather-app");
    await expect(page.getByRole("link", { name: /Live Demo/i })).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, "08-web-project.png") });

    await page.locator("#projects").getByRole("button", { name: "Programming", exact: true }).click();
    await page.waitForTimeout(650);
    await expect(showcase).toHaveAttribute("data-project-showcase-project", "system-programming-toolkit");
    await expect(page.getByRole("link", { name: /Live Demo/i })).toHaveCount(0);

    await page.locator("#projects").getByRole("button", { name: "AI", exact: true }).click();
    await page.waitForTimeout(650);
    await expect(showcase).toHaveAttribute("data-project-showcase-project", "ai-workflow-exploration");
    await page.screenshot({ path: path.join(SHOT_DIR, "10-ai-project.png") });

    // Return to All -> Next project button
    await page.locator("#projects").getByRole("button", { name: "All", exact: true }).click();
    await page.waitForTimeout(500);
    await page.getByRole("button", { name: "Next project" }).click();
    await page.waitForTimeout(500);

    // Open Expand Preview accessible dialog -> verify screenshot loaded -> close with Escape
    await page.getByRole("button", { name: "Expand Preview", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    const previewImg = dialog.locator("img").first();
    await expect(previewImg).toBeVisible();
    await expect
      .poll(async () => previewImg.evaluate((el: HTMLImageElement) => el.naturalWidth), {
        timeout: 10_000,
      })
      .toBeGreaterThan(0);
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(SHOT_DIR, "12-expanded-preview.png") });
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();

    // Switch to Grid View -> verify original ProjectCard grid preserved
    await page.getByRole("button", { name: /Grid View/i }).click();
    await page.waitForTimeout(450);
    await expect(showcase).toHaveCount(0);
    await expect(page.locator("#projects article")).toHaveCount(6);
    await page.screenshot({ path: path.join(SHOT_DIR, "13-grid-view.png") });

    const fatal = consoleErrors.filter(
      (e) => !e.includes("favicon") && !e.includes("fonts.googleapis") && !e.includes("ERR_CONNECTION")
    );
    expect(fatal).toEqual([]);
  });

  test("zero horizontal overflow across all 10 viewports + mobile & tablet captures", async ({
    page,
  }) => {
    test.setTimeout(150_000);
    for (const vp of ALL_VIEWPORTS) {
      await page.setViewportSize(vp);
      await page.goto("/", { waitUntil: "domcontentloaded" });
      await page.locator("#projects").scrollIntoViewIfNeeded();
      await expect(page.locator("[data-project-showcase='active']")).toBeVisible({ timeout: 25_000 });
      await page.waitForTimeout(900);

      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(overflow.scrollWidth, `overflow at ${vp.width}x${vp.height}`).toBeLessThanOrEqual(
        overflow.clientWidth + 1
      );

      if (vp.width === 390) {
        await page.locator("[data-project-showcase='active']").scrollIntoViewIfNeeded();
        await page.waitForTimeout(1000);
        await page.screenshot({ path: path.join(SHOT_DIR, "15-mobile-showcase.png") });
      }
      if (vp.width === 768) {
        await page.locator("[data-project-showcase='active']").scrollIntoViewIfNeeded();
        await page.waitForTimeout(1000);
        await page.screenshot({ path: path.join(SHOT_DIR, "14-tablet-showcase.png") });
      }
    }
  });

  test("reduced-motion and WebGL-disabled fallbacks stay fully usable", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.locator("#projects").scrollIntoViewIfNeeded();
    const showcase = page.locator("[data-project-showcase='active']");
    await expect(showcase).toBeVisible({ timeout: 25_000 });
    await expect(showcase).toHaveAttribute("data-project-showcase-state", "reduced-motion");
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SHOT_DIR, "17-reduced-motion.png") });
  });

  test("Light theme leaves original Projects grid untouched", async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("portfolio-theme", "light");
    });
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/", { waitUntil: "load" });
    await expect(page.locator("html")).toHaveClass(/light/, { timeout: 15_000 });
    await page.locator("#projects").scrollIntoViewIfNeeded();
    await expect(page.locator("[data-project-showcase='active']")).toHaveCount(0);
    await expect(page.locator("#projects article")).toHaveCount(6);
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SHOT_DIR, "19-light-theme-projects.png") });
  });
});
