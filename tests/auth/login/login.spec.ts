import { test, expect } from "@playwright/test";
import { LoginPage } from "../../../pages/LoginPage";

// Positive login test: Verifies branch-manager credentials, dashboard navigation, loaded state, and a dashboard screenshot.
test("Branch Manager should be able to sign in", async ({ page }) => {
  const loginPage = new LoginPage(page);

  await loginPage.navigate();

  const email = process.env.TEST_EMAIL;
  const password = process.env.TEST_PASSWORD;

  expect(email).toBeTruthy();
  expect(password).toBeTruthy();

  await loginPage.login(email!, password!);

  // Verify successful dashboard navigation
  await expect(page).toHaveURL(/\/dashboard/);

  // Verify dashboard is loaded
  await expect(page.locator("body")).not.toContainText("Signing in...");

  console.log("Login successful!");
  console.log("Dashboard URL:", page.url());
  console.log("Page title:", await page.title());

  await page.screenshot({
    path: "test-results/branch-manager-dashboard.png",
    fullPage: true,
  });
});
