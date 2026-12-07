import { test, expect } from "@playwright/test";

// Smoke test: Verifies the application opens and its URL resolves to the expected hosted site.
test("Tracking Bottles application should load", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveURL(/bighorn-bottling\.vercel\.app/);

  console.log("Page title:", await page.title());
});
