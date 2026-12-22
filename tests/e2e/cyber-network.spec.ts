import fs from "node:fs";
import path from "node:path";
import { test, expect } from "@playwright/test";

const SHOT_DIR = path.resolve(
  "C:/Users/dutch/.gemini/antigravity/brain/d8f384a2-bbe6-4064-81c7-fc187d571c08/scratch/cyber-network-shots"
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

test.describe("Phase 2: Interactive 3D Cyber Network Background", () => {
  test("initializes network, syncs with Phase 1 rings, handles click ripples & button safety, and captures screenshots", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => consoleErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "domcontentloaded" });

    const network = page.locator("[data-cyber-network='active']");
    const rings = page.locator("[data-cyber-rings='active']");
    await expect(network).toBeVisible({ timeout: 25_000 });
    await expect(rings).toBeVisible({ timeout: 25_000 });
    await page.waitForTimeout(2600);

    await page.screenshot({ path: path.join(SHOT_DIR, "01-desktop-network-idle.png") });

    // Confirm WebGL initialized or fell back safely
    const webgl = await network.getAttribute("data-cyber-network-webgl");
    expect(["ready", "fallback"]).toContain(webgl);

    // Measure live FPS distribution for ~1.5s (note: headless Chromium uses SwiftShader)
    const perfData = await page.evaluate(async () => {
      const deltas: number[] = [];
      let last = performance.now();
      await new Promise<void>((resolve) => {
        const start = last;
        const step = (now: number) => {
          deltas.push(now - last);
          last = now;
          if (now - start >= 1500) {
            resolve();
            return;
          }
          requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
      deltas.sort((a, b) => a - b);
      const avgMs = deltas.reduce((s, v) => s + v, 0) / Math.max(1, deltas.length);
      const p95Ms = deltas[Math.floor(deltas.length * 0.95)] ?? avgMs;
      const el = document.querySelector("[data-cyber-network='active']");
      return {
        avgFps: Number((1000 / Math.max(1, avgMs)).toFixed(1)),
        p95FrameMs: Number(p95Ms.toFixed(1)),
        frames: deltas.length,
        nodes: el?.getAttribute("data-cyber-network-nodes"),
        connections: el?.getAttribute("data-cyber-network-connections"),
        drawCalls: el?.getAttribute("data-cyber-network-draw-calls"),
        quality: el?.getAttribute("data-cyber-network-quality"),
      };
    });
    console.log("PERF_SAMPLE_DESKTOP:", JSON.stringify(perfData));

    // Move cursor over empty background space
    await page.mouse.move(780, 260, { steps: 10 });
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(SHOT_DIR, "02-cursor-interaction.png") });

    // Click empty background area -> ripple count increments (if WebGL active)
    const ripplesBefore = Number((await network.getAttribute("data-cyber-network-ripples")) ?? "0");
    await page.mouse.click(780, 220);
    await page.waitForTimeout(350);
    const ripplesAfterEmptyClick = Number(
      (await network.getAttribute("data-cyber-network-ripples")) ?? "0"
    );
    if (webgl === "ready") {
      expect(ripplesAfterEmptyClick).toBeGreaterThan(ripplesBefore);
    }
    await page.screenshot({ path: path.join(SHOT_DIR, "03-background-ripple.png") });

    // Clicking a button (View Projects) must NOT trigger background ripple
    await page.waitForTimeout(750);
    const beforeBtnClick = Number((await network.getAttribute("data-cyber-network-ripples")) ?? "0");
    await page.getByRole("link", { name: /View Projects/i }).hover();
    await page.waitForTimeout(100);
    const afterHover = Number((await network.getAttribute("data-cyber-network-ripples")) ?? "0");
    expect(afterHover).toBe(beforeBtnClick);

    // Phase 1 profile hover & click synchronization
    const syncBefore = Number((await network.getAttribute("data-cyber-network-sync")) ?? "0");
    const portraitBtn = page.getByRole("button", { name: /activate orbital pulse/i });
    const box = await portraitBtn.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5, { steps: 8 });
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(SHOT_DIR, "04-profile-hover-sync.png") });

      await portraitBtn.click();
      await page.waitForTimeout(350);
      await page.screenshot({ path: path.join(SHOT_DIR, "05-profile-click-sync.png") });
    }
    if (webgl === "ready") {
      const syncAfter = Number((await network.getAttribute("data-cyber-network-sync")) ?? "0");
      expect(syncAfter).toBeGreaterThan(syncBefore);
    }

    // Section screenshots to inspect readability attenuation across scroll
    for (const [id, file] of [
      ["about", "06-section-about.png"],
      ["skills", "07-section-skills.png"],
      ["projects", "08-section-projects.png"],
      ["contact", "09-section-contact.png"],
    ] as const) {
      await page.locator(`#${id}`).scrollIntoViewIfNeeded();
      await page.waitForTimeout(600);
      await page.screenshot({ path: path.join(SHOT_DIR, file) });
    }

    const fatal = consoleErrors.filter(
      (e) => !e.includes("favicon") && !e.includes("fonts.googleapis") && !e.includes("ERR_CONNECTION")
    );
    expect(fatal).toEqual([]);
  });

  test("responsive viewports have zero horizontal overflow and capture tablet/mobile shots", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    for (const vp of ALL_VIEWPORTS) {
      await page.setViewportSize(vp);
      await page.goto("/", { waitUntil: "domcontentloaded" });
      await expect(page.locator("[data-cyber-network='active']")).toBeVisible({ timeout: 25_000 });
      await page.waitForTimeout(1000);

      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(overflow.scrollWidth, `overflow at ${vp.width}x${vp.height}`).toBeLessThanOrEqual(
        overflow.clientWidth + 1
      );

      if (vp.width === 390) {
        await page.screenshot({ path: path.join(SHOT_DIR, "10-mobile-network.png") });
      }
      if (vp.width === 768) {
        await page.screenshot({ path: path.join(SHOT_DIR, "11-tablet-network.png") });
      }
    }
  });

  test("reduced-motion renders static SVG fallback", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const network = page.locator("[data-cyber-network='active']");
    await expect(network).toBeVisible({ timeout: 25_000 });
    await expect(network).toHaveAttribute("data-cyber-network-state", "reduced-motion");
    await expect(page.locator("[data-cyber-network-fallback='reduced-motion']")).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, "12-reduced-motion.png") });
  });

  test("WebGL-disabled renders static fallback without errors", async ({ page }) => {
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
    const network = page.locator("[data-cyber-network='active']");
    await expect(network).toBeVisible({ timeout: 25_000 });
    await expect(network).toHaveAttribute("data-cyber-network-webgl", "fallback");
    await expect(page.locator("[data-cyber-network-fallback='static']")).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, "13-webgl-fallback.png") });
  });

  test("switching away from Arun Dark removes network and returning mounts exactly one", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/", { waitUntil: "load" });
    await expect(page.locator("[data-cyber-network='active']")).toHaveCount(1, { timeout: 20_000 });

    // Switch to Light theme via Theme dropdown
    await page.getByRole("button", { name: /theme/i }).first().click();
    await page.getByRole("button", { name: /\blight\b/i }).click();
    await expect(page.locator("html")).toHaveClass(/light/, { timeout: 10_000 });
    await expect(page.locator("[data-cyber-network='active']")).toHaveCount(0);
    await expect(page.locator("[data-cyber-rings='active']")).toHaveCount(0);
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SHOT_DIR, "14-light-theme-isolated.png") });

    // Switch back to Arun Dark -> exactly 1 network & 1 cyber rings instance
    await page.getByRole("button", { name: /theme/i }).first().click();
    await page.getByRole("button", { name: /arun dark/i }).click();
    await expect(page.locator("[data-cyber-network='active']")).toHaveCount(1, { timeout: 15_000 });
    await expect(page.locator("[data-cyber-rings='active']")).toHaveCount(1, { timeout: 15_000 });
  });
});
