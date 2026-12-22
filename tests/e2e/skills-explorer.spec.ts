import fs from "node:fs";
import path from "node:path";
import { test, expect } from "@playwright/test";

const SHOT_DIR = path.resolve(
  "C:/Users/dutch/.gemini/antigravity/brain/d8f384a2-bbe6-4064-81c7-fc187d571c08/scratch/skills-explorer-shots"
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

test.describe("Phase 5: Interactive 3D Skills Explorer", () => {
  test("renders 3D sphere, drags, selects skills, syncs to Projects laptop, filters, searches, and toggles Grid View", async ({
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

    // Scroll to Skills section
    await page.locator("#skills").scrollIntoViewIfNeeded();
    const explorer = page.locator("[data-skills-explorer]");
    await expect(explorer).toBeVisible({ timeout: 20_000 });
    await page.waitForTimeout(700);

    // Confirm all 26 skill nodes exist on the 3D sphere with zero extra WebGL canvases inside Skills
    const initialStats = await page.evaluate(() => {
      const section = document.querySelector("#skills");
      const nodes = section?.querySelectorAll("[data-skill-node]") ?? [];
      const canvases = section?.querySelectorAll("canvas") ?? [];
      const firstTransform = (nodes[0] as HTMLElement | undefined)?.style.transform ?? "";
      return {
        nodeCount: nodes.length,
        canvasCount: canvases.length,
        firstTransform,
        renderMode: section
          ?.querySelector("[data-skills-explorer]")
          ?.getAttribute("data-render-mode"),
      };
    });
    expect(initialStats.nodeCount).toBe(26);
    expect(initialStats.canvasCount).toBe(0);
    expect(initialStats.renderMode).toBe("3d-projection");
    expect(initialStats.firstTransform).toContain("translate3d");

    await page.screenshot({ path: path.join(SHOT_DIR, "01-desktop-all-skills.png") });

    // Drag the sphere and confirm 3D transform updates
    const sphere = page.locator("[data-skills-sphere]");
    const box = await sphere.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      const cx = box.x + box.width * 0.5;
      const cy = box.y + box.height * 0.5;
      await page.mouse.move(cx, cy);
      await page.mouse.down();
      await page.mouse.move(cx - 120, cy + 45, { steps: 10 });
      await page.mouse.up();
      await page.waitForTimeout(350);
    }

    const rotatedTransform = await page.evaluate(() => {
      const first = document.querySelector("#skills [data-skill-node]") as HTMLElement | null;
      return first?.style.transform ?? "";
    });
    expect(rotatedTransform).not.toBe(initialStats.firstTransform);
    await page.screenshot({ path: path.join(SHOT_DIR, "02-sphere-rotated.png") });

    // Select Pause / Resume and Reset View controls
    const pauseBtn = page.locator("#skills").getByRole("button", { name: /^Pause$/i });
    await pauseBtn.click();
    await expect(
      page.locator("#skills").getByRole("button", { name: /^Resume$/i })
    ).toBeVisible();
    await page.locator("#skills").getByRole("button", { name: /Reset View/i }).click();
    await page.waitForTimeout(450);

    // Select "React" via quick-select and verify related projects appear
    await page.locator("#skills [data-selector-skill='React']").click();
    await expect(page.locator("[data-selected-skill='React']")).toBeVisible();
    await expect(page.locator("[data-related-project='portfolio-website']")).toBeVisible();
    await page.locator("#skills").scrollIntoViewIfNeeded();
    await page.evaluate(() => {
      const sec = document.getElementById("skills");
      if (sec) window.scrollTo({ top: sec.offsetTop + 120, behavior: "instant" });
    });
    await page.waitForTimeout(650);
    await page.screenshot({ path: path.join(SHOT_DIR, "03-react-selected.png") });

    // Category switch: Programming (3 skills)
    await page.locator("#skills").getByRole("button", { name: "Programming", exact: true }).click();
    await page.waitForTimeout(550);
    const progCount = await page.locator("#skills [data-skill-node]").count();
    expect(progCount).toBe(3);
    await page.screenshot({ path: path.join(SHOT_DIR, "04-programming-3-nodes.png") });

    // Select "C" and navigate straight to its verified project in Phase 4 laptop showcase
    await page.locator("#skills [data-selector-skill='C']").click();
    await expect(page.locator("[data-related-project='system-programming-toolkit']")).toBeVisible();
    await page.locator("[data-related-project='system-programming-toolkit']").click();
    await page.waitForTimeout(1400);

    const activeProject = await page
      .locator("[data-project-showcase='active']")
      .getAttribute("data-project-showcase-project");
    expect(activeProject).toBe("system-programming-toolkit");

    // Return to Skills, switch to All Skills, test search + keyboard navigation + Grid View
    await page.locator("#skills").scrollIntoViewIfNeeded();
    await page.locator("#skills").getByRole("button", { name: "All Skills", exact: true }).click();
    await page.waitForTimeout(300);

    const search = page.locator("#skills").getByRole("searchbox", { name: /Find a skill/i });
    await search.fill("Wireshark");
    await expect(page.locator("#skills [data-selector-skill]")).toHaveCount(1);
    await search.fill("");

    // Toggle Grid View
    await page.locator("#skills").getByRole("button", { name: /Grid View/i }).click();
    await expect(page.locator("[data-skills-explorer]")).toHaveCount(0);
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(SHOT_DIR, "05-dark-grid-view.png") });

    // Back to 3D Explorer
    await page.locator("#skills").getByRole("button", { name: /3D Explorer/i }).click();
    await expect(page.locator("[data-skills-explorer]")).toBeVisible();

    // Quick Phase 3 regression check (no dark backdrop circle behind ID card)
    await page.locator("#about").scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(SHOT_DIR, "06-phase3-id-card-regression.png") });

    // Filter out benign network/analytics console errors if any
    const realErrors = consoleErrors.filter(
      (msg) => !msg.includes("favicon") && !msg.includes("Failed to load resource")
    );
    expect(realErrors).toEqual([]);
  });

  test("handles 10 responsive viewports without horizontal overflow", async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto("/", { waitUntil: "domcontentloaded" });

    for (const vp of ALL_VIEWPORTS) {
      await page.setViewportSize(vp);
      await page.locator("#skills").scrollIntoViewIfNeeded();
      await page.waitForTimeout(220);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow, `Overflow at ${vp.width}x${vp.height}`).toBeLessThanOrEqual(1);

      if (vp.width === 390) {
        await page.evaluate(() => {
          const sec = document.getElementById("skills");
          if (sec) window.scrollTo({ top: sec.offsetTop, behavior: "instant" });
        });
        await page.waitForTimeout(350);
        await page.screenshot({ path: path.join(SHOT_DIR, "07-mobile-390.png") });
      }
      if (vp.width === 768) {
        await page.evaluate(() => {
          const sec = document.getElementById("skills");
          if (sec) window.scrollTo({ top: sec.offsetTop, behavior: "instant" });
        });
        await page.waitForTimeout(350);
        await page.screenshot({ path: path.join(SHOT_DIR, "08-tablet-768.png") });
      }
    }
  });

  test("uses static fallback under prefers-reduced-motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1600);
    await page.evaluate(() => {
      const sec = document.getElementById("skills");
      if (sec) window.scrollTo({ top: sec.offsetTop, behavior: "instant" });
    });
    await expect(page.locator("[data-skills-fallback]")).toBeVisible({ timeout: 15_000 });
    await expect(page.locator("[data-skills-explorer]")).toHaveAttribute(
      "data-render-mode",
      "fallback"
    );
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SHOT_DIR, "09-reduced-motion.png") });
  });

  test("isolates Light theme completely with original Programming default", async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("portfolio-theme", "light");
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "load" });
    await expect(page.locator("html")).toHaveClass(/light/, { timeout: 15_000 });
    await page.waitForTimeout(1200);
    await page.evaluate(() => {
      const sec = document.getElementById("skills");
      if (sec) window.scrollTo({ top: sec.offsetTop, behavior: "instant" });
    });
    await page.waitForTimeout(450);

    await expect(page.locator("[data-skills-explorer]")).toHaveCount(0);
    await expect(
      page.locator("#skills").getByRole("button", { name: "All Skills", exact: true })
    ).toHaveCount(0);
    await expect(
      page.locator("#skills").getByRole("button", { name: "Programming", exact: true })
    ).toHaveAttribute("aria-pressed", "true");
    await page.screenshot({ path: path.join(SHOT_DIR, "10-light-theme-isolated.png") });
  });
});
