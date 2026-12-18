import { test, expect } from "@playwright/test";

test.describe("ArunX Linux Lab E2E", () => {
  test("does not load Linux assets on /terminal before clicking Start Linux", async ({ page }) => {
    test.setTimeout(60_000);
    const linuxRequests: string[] = [];
    page.on("request", (req) => {
      if (req.url().includes("/linux/")) {
        linuxRequests.push(req.url());
      }
    });

    await page.goto("/terminal", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("button", { name: /Start Linux/i })).toBeVisible();
    await page.waitForTimeout(1000);
    expect(linuxRequests).toEqual([]);
  });

  test("boots real Linux, creates /home/guest portfolio & labs, and executes commands", async ({ page }) => {
    test.setTimeout(150_000);

    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(`console.error: ${msg.text()}`);
    });
    page.on("requestfailed", (req) => {
      errors.push(`requestfailed: ${req.url()} (${req.failure()?.errorText})`);
    });

    const externalRequests: string[] = [];
    page.on("request", (req) => {
      const url = req.url();
      if (
        url.startsWith("http") &&
        !url.startsWith("http://127.0.0.1") &&
        !url.startsWith("http://localhost") &&
        !url.startsWith("https://fonts.")
      ) {
        externalRequests.push(url);
      }
    });

    await page.goto("/terminal", { waitUntil: "load" });
    const startBtn = page.getByRole("button", { name: /Start Linux/i });
    await expect(startBtn).toBeVisible();
    await page.waitForTimeout(1000);
    await startBtn.click();
    await expect(page.getByText("idle", { exact: true })).toBeHidden({ timeout: 10_000 });
    await expect(page.getByRole("progressbar", { name: /Linux VM loading progress/i })).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByText(/\d+%/)).toBeVisible({ timeout: 10_000 });

    // Wait for VM to reach ready state and render guest@arunx:~$
    try {
      await expect(page.getByText("ready", { exact: true })).toBeVisible({ timeout: 45_000 });
    } catch (err) {
      throw new Error(`VM did not reach ready. Browser errors: ${JSON.stringify(errors)} | ${(err as Error).message}`);
    }
    await expect(page.locator(".xterm")).toBeVisible();

    // Focus terminal and execute genuine Linux commands in two batches so 24-row viewport keeps all outputs visible during assertions
    await page.locator(".xterm").click();
    await page.keyboard.type(
      'whoami && sudo whoami && which nano && uname -a && pwd && ls -la && mkdir test && cd test && echo "Hello ArunX" > hello.txt && cat hello.txt && chmod 644 hello.txt',
      { delay: 5 }
    );
    await page.keyboard.press("Enter");

    await expect(page.locator(".xterm-rows")).toContainText("guest", { timeout: 15_000 });
    await expect(page.locator(".xterm-rows")).toContainText("root", { timeout: 15_000 });
    await expect(page.locator(".xterm-rows")).toContainText("/usr/bin/nano", { timeout: 15_000 });
    await expect(page.locator(".xterm-rows")).toContainText("Linux arunx", { timeout: 15_000 });
    await expect(page.locator(".xterm-rows")).toContainText("/home/guest", { timeout: 15_000 });
    await expect(page.locator(".xterm-rows")).toContainText("Hello ArunX", { timeout: 15_000 });

    await page.keyboard.type("ps && free && ls ~/labs", { delay: 5 });
    await page.keyboard.press("Enter");
    await expect(page.locator(".xterm-rows")).toContainText("lab1_linux_fundamentals.txt", { timeout: 15_000 });

    // Test Pause / Resume / Save Session / Fullscreen
    await page.getByRole("button", { name: "Save Session" }).click();
    await expect(page.getByText(/Session saved to browser IndexedDB/i)).toBeVisible({ timeout: 10_000 });

    await page.getByRole("button", { name: "Pause VM" }).click();
    await expect(page.getByText("paused", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Resume VM" }).click();
    await expect(page.getByText("ready", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Fullscreen" }).click();
    await expect(page.getByRole("button", { name: "Exit Fullscreen" })).toBeVisible();
    await page.getByRole("button", { name: "Exit Fullscreen" }).click();

    expect(externalRequests).toEqual([]);
  });

  test("renders responsive mobile layout cleanly", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/terminal", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "ArunX Linux Lab", level: 1 })).toBeVisible();
    await expect(page.getByRole("button", { name: /Start Linux/i })).toBeVisible();
  });

  test("shows progress bar and percentage on /terminal/embed and boots to ready", async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto("/terminal/embed", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("progressbar", { name: /Linux VM loading progress/i })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText(/\d+%/).first()).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("ready", { exact: true })).toBeVisible({ timeout: 60_000 });
    await expect(page.locator(".xterm")).toBeVisible();
  });
});
