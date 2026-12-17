import { test, expect } from "@playwright/test";

test.use({
  storageState: "playwright/.auth/driver.json",
});

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Driver
 * Module: Smoke
 * Objective: Verify verify reusable authenticated session using the explicit actions and assertions in this test.
 * Steps: Follow the verify reusable authenticated session flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep this scenario read-only or limited to local authentication state; do not make persistent business-data changes.
 */
test("Driver - verify reusable authenticated session", async ({ page }) => {
  console.log("\n========== DRIVER SESSION REUSE ==========");

  // Navigate directly without entering credentials.
  await page.goto("/dashboard");

  await expect(page).toHaveURL(/\/dashboard/);

  // Verify authenticated session.
  await expect
    .poll(async () => {
      return page.evaluate(() => Boolean(localStorage.getItem("access_token")));
    })
    .toBe(true);

  console.log("Authentication token: PRESENT");

  // Verify authenticated dashboard.
  await expect(
    page.getByRole("button", {
      name: "Assets",
      exact: true,
    }),
  ).toBeVisible({ timeout: 15000 });

  console.log("Assets navigation: VISIBLE");

  // Verify login screen is not displayed.
  await expect(
    page.getByRole("button", {
      name: "Sign in",
      exact: true,
    }),
  ).toBeHidden();

  console.log("Login screen: NOT DISPLAYED");

  // Verify truck selection is not required again.
  await expect(
    page.getByRole("heading", {
      name: "Select Truck",
      exact: true,
    }),
  ).toBeHidden();

  console.log("Truck selection screen: NOT DISPLAYED");

  console.log("Driver session reuse: PASSED");
});
