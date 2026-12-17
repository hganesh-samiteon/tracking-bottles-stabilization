import { test, expect } from "@playwright/test";

// Smoke test: Verifies the application opens and its URL resolves to the expected hosted site.
/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Unauthenticated or framework scenario; see its Playwright project
 * Module: Smoke
 * Objective: Verify Tracking Bottles application should load using the explicit actions and assertions in this test.
 * Steps: Follow the Tracking Bottles application should load flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep this scenario read-only or limited to local authentication state; do not make persistent business-data changes.
 */
test("Tracking Bottles application should load", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveURL(/bighorn-bottling\.vercel\.app/);

  console.log("Page title:", await page.title());
});
