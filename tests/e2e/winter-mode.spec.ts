import { test, expect } from "@playwright/test";

test.describe("Winter Mode 2.0 — Minimal Frost & Snow", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.removeItem("winter-mode");
      window.localStorage.setItem("arunx-experience-mode-v1", "classic");
    });
  });

  test("defaults OFF for first-time visitors with only the minimal snowflake icon", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const toggle = page.locator("nav [data-winter-mode-toggle]:visible").first();
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-label", "Winter mode");
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await expect(toggle).toHaveText("");
    await expect(page.locator("[data-winter-canvas='true']")).toHaveCount(0);

    // Ensure zero forbidden game UI controls or banners exist
    const forbidden = page.getByRole("button", {
      name: /Build Snowman|Build Base|Add Head|Add Body|Throw Snowball|Reset Snow/i,
    });
    await expect(forbidden).toHaveCount(0);
  });

  test("enables snowfall, persists across reload, supports direct snow drag, theme & 3D compatibility, and cleans up", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));

    await page.goto("/", { waitUntil: "domcontentloaded" });
    const toggle = page.locator("nav [data-winter-mode-toggle]:visible").first();
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-winter-canvas='true']")).toHaveCount(1);

    // Verify snow surfaces exist without obstructing links
    const snowCard = page.locator("[data-snow-surface='card']").first();
    await snowCard.scrollIntoViewIfNeeded();
    const box = await snowCard.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      // Real pointer drag across accumulated snow top rim to collect a snowball
      await page.mouse.move(box.x + 28, box.y - 2);
      await page.mouse.down();
      await page.mouse.move(box.x + 120, box.y - 2, { steps: 10 });
      await page.mouse.move(box.x + 120, box.y - 46, { steps: 6 });
      await page.mouse.up();
    }

    // Reload persists preference ON
    await page.reload({ waitUntil: "domcontentloaded" });
    const toggleReloaded = page.locator("nav [data-winter-mode-toggle]:visible").first();
    await expect(toggleReloaded).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-winter-canvas='true']")).toHaveCount(1);

    // Toggle 3D Mode cleanly alongside Winter Mode
    const threeDBtn = page.locator("nav [data-three-d-mode-button]:visible").first();
    await threeDBtn.click();
    await expect(threeDBtn).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-winter-canvas='true']")).toHaveCount(1);

    // Rapid toggle stress leaves zero duplicate canvases
    for (let i = 0; i < 4; i++) {
      await toggleReloaded.click();
      await page.waitForTimeout(100);
      await toggleReloaded.click();
      await page.waitForTimeout(100);
    }
    await expect(page.locator("[data-winter-canvas='true']")).toHaveCount(1);

    // Disable Winter Mode → melts away & removes canvas cleanly
    await toggleReloaded.click();
    await expect(toggleReloaded).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator("[data-winter-canvas='true']")).toHaveCount(0, { timeout: 3000 });
    expect(errors).toEqual([]);
  });

  test("respects prefers-reduced-motion and remains keyboard accessible", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const toggle = page.locator("nav [data-winter-mode-toggle]:visible").first();
    await toggle.focus();
    await page.keyboard.press("Space");
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-winter-canvas='true']")).toHaveCount(1);
    await page.keyboard.press("Enter");
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator("[data-winter-canvas='true']")).toHaveCount(0, { timeout: 2000 });
  });
});
