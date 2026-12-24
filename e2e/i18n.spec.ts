import { expect, test } from "@playwright/test";

test.describe("languages", () => {
  test.skip(({ isMobile }) => isMobile);
  test.use({ locale: "fr-FR" });

  test("follows the browser language, and remembers the one picked on the device", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(
      page.getByRole("heading", { level: 1, name: /un nouveau jeu chaque semaine/i }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: /jouer à flip/i })).toBeVisible();

    await page.getByTestId("language").selectOption("de");
    await expect(page.getByRole("heading", { level: 1, name: /jede woche ein neues spiel/i })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "de");

    // The choice survives a reload and applies to every page, though the browser still asks for French.
    await page.goto("/flip");
    await expect(page.getByText(/leertaste drücken, klicken oder tippen/i)).toBeVisible();
    await expect(page.getByTestId("language")).toHaveValue("de");
  });
});
