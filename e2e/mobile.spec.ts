import { expect, test } from "@playwright/test";

test("plays with a tap on a phone, without zooming the game", async ({ page }) => {
  await page.goto("/flip");
  const surface = page.getByTestId("game-surface");
  // No double-tap zoom or scrolling on the game; the rest of the page stays zoomable.
  await expect(surface).toHaveCSS("touch-action", "none");
  const viewport = await page.locator('meta[name="viewport"]').getAttribute("content");
  expect(viewport).not.toContain("user-scalable=no");

  await expect(page.getByText(/press space, click or tap/i)).toBeVisible();
  await surface.tap();
  await expect(page.locator("[data-phase=playing]")).toBeVisible();
  await surface.tap();
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 40_000 });
  await expect(page.getByTestId("submission")).toHaveAttribute("data-status", "recorded", {
    timeout: 30_000,
  });
});
