import { test, expect } from "@playwright/test";

test.use({
  storageState: "playwright/.auth/driver.json",
});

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
