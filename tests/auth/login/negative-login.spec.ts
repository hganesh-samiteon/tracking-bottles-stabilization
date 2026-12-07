import { test, expect } from "@playwright/test";
import { LoginPage } from "../../../pages/LoginPage";

// Negative login test: Attempts login with a valid email and deliberately incorrect password, then verifies dashboard access is denied.
test("Invalid password should not allow login", async ({ page }) => {
  const loginPage = new LoginPage(page);

  await loginPage.navigate();

  await loginPage.login(process.env.TEST_EMAIL!, "WrongPassword123!");

  await expect(page).not.toHaveURL(/\/dashboard/);

  console.log("Invalid password was rejected.");
});

// Negative login test: Attempts login with an unregistered email and valid-format password, then verifies dashboard access is denied.
test("Invalid email should not allow login", async ({ page }) => {
  const loginPage = new LoginPage(page);

  await loginPage.navigate();

  await loginPage.login("invalid-user@example.com", "SomePassword123!");

  await expect(page).not.toHaveURL(/\/dashboard/);

  console.log("Invalid email was rejected.");
});

// Validation test: Attempts login with empty credentials and verifies the user remains outside the dashboard.
test("Empty credentials should not allow login", async ({ page }) => {
  const loginPage = new LoginPage(page);

  await loginPage.navigate();

  await loginPage.signInButton.click();

  // Browser should remain on the login page
  await expect(page).not.toHaveURL(/\/dashboard/);

  console.log("Empty credentials were rejected.");
});
