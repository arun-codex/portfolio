import { test, expect } from "@playwright/test";

test.describe("Packet Snake 2.0 E2E", () => {
  test("renders, starts game, responds to keyboard, pauses, and switches tabs cleanly", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await page.goto("/packet-snake", { waitUntil: "load" });
    await expect(page.getByRole("heading", { name: "PACKET SNAKE 2.0" })).toBeVisible();

    const startBtn = page.getByRole("button", { name: /Start Game/i });
    await expect(startBtn).toBeVisible();
    await startBtn.click();

    await expect(page.getByRole("button", { name: /Pause/i })).toBeVisible();

    // Send directional keys and pause
    await page.keyboard.press("ArrowUp");
    await page.waitForTimeout(200);
    await page.keyboard.press("ArrowLeft");
    await page.waitForTimeout(200);
    await page.keyboard.press("Space");

    await expect(page.getByText("PAUSED")).toBeVisible();
    await page.getByRole("button", { name: /Resume/i }).click();
    await expect(page.getByRole("button", { name: /Pause/i })).toBeVisible();

    // Test Settings, Leaderboard, Achievements tabs
    await page.getByRole("button", { name: "Settings" }).click();
    await expect(page.getByText("GAME MODE")).toBeVisible();
    await page.getByRole("button", { name: "Back to Game" }).click();

    await page.getByRole("button", { name: "Leaderboard" }).click();
    await expect(page.getByText(/Local Browser Leaderboard/i)).toBeVisible();
    await page.getByRole("button", { name: "Back to Game" }).click();

    await page.getByRole("button", { name: "Achievements" }).click();
    await expect(page.getByText("Network Master", { exact: true })).toBeVisible();

    expect(errors).toEqual([]);
  });
});
