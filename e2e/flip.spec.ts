import { expect, test } from "@playwright/test";

test.describe("desktop", () => {
  test.skip(({ isMobile }) => isMobile);

  test("home explains the concept and opens the game of the week", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: /a new game every week/i })).toBeVisible();
    await page.getByRole("link", { name: /play flip/i }).click();
    await expect(page).toHaveURL(/\/flip$/);
    await expect(page.getByRole("heading", { name: /flip/i })).toBeVisible();
    await expect(page.getByText(/now playing/i)).toBeVisible();
    await expect(page.getByTestId("world-best")).toBeVisible();
    await expect(page.getByTestId("games-played")).toBeVisible();
  });

  test("a game played with the keyboard is replayed and recorded by the server", async ({ page }) => {
    await page.goto("/flip");
    const before = Number(await page.getByTestId("games-played").textContent());
    await expect(page.getByText(/press space, click or tap/i)).toBeVisible();

    await page.keyboard.press("Space");
    // Without any further press the runner soon hits a block.
    await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 40_000 });
    await expect(page.getByTestId("submission")).toHaveAttribute("data-status", "recorded", {
      timeout: 30_000,
    });
    await expect(page.getByTestId("games-played")).toHaveText(String(before + 1));

    // The personal best is kept on the device.
    const score = await page.getByTestId("final-score").textContent();
    await page.reload();
    await expect(page.getByTestId("best-score")).toHaveText(Number(score) > 0 ? String(score) : "—");
  });

  test("pauses when the tab is hidden", async ({ page }) => {
    await page.goto("/flip");
    await expect(page.getByText(/press space, click or tap/i)).toBeVisible();
    await page.keyboard.press("Space");
    await expect(page.locator("[data-phase=playing]")).toBeVisible();
    await page.evaluate(() => {
      Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await expect(page.getByText(/paused/i)).toBeVisible();
  });

  test("remembers the mute setting", async ({ page }) => {
    await page.goto("/flip");
    await page.getByRole("button", { name: /mute sound/i }).click();
    await expect(page.getByRole("button", { name: /turn sound on/i })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.reload();
    await expect(page.getByRole("button", { name: /turn sound on/i })).toBeVisible();
  });

  test("unknown games are 404 and the privacy page exists", async ({ page }) => {
    const response = await page.goto("/does-not-exist");
    expect(response?.status()).toBe(404);
    await page.goto("/privacy");
    await expect(page.getByText(/never stored/i)).toBeVisible();
  });
});
