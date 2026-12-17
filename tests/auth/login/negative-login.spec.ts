import { test, expect } from "@playwright/test";
import { LoginPage } from "../../../pages/LoginPage";

// Negative login test: Attempts login with a valid email and deliberately incorrect password, then verifies dashboard access is denied.
/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Unauthenticated or framework scenario; see its Playwright project
 * Module: Authentication
 * Objective: Verify Invalid password should not allow login using the explicit actions and assertions in this test.
 * Steps: Follow the Invalid password should not allow login flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected.
 * Data Safety: Keep this scenario read-only or limited to local authentication state; do not make persistent business-data changes.
 */
test("Invalid password should not allow login", async ({ page }) => {
  const loginPage = new LoginPage(page);

  await loginPage.navigate();

  await loginPage.login(process.env.TEST_EMAIL!, "WrongPassword123!");

  await expect(page).not.toHaveURL(/\/dashboard/);

  console.log("Invalid password was rejected.");
});

// Negative login test: Attempts login with an unregistered email and valid-format password, then verifies dashboard access is denied.
/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Unauthenticated or framework scenario; see its Playwright project
 * Module: Authentication
 * Objective: Verify Invalid email should not allow login using the explicit actions and assertions in this test.
 * Steps: Follow the Invalid email should not allow login flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected.
 * Data Safety: Keep this scenario read-only or limited to local authentication state; do not make persistent business-data changes.
 */
test("Invalid email should not allow login", async ({ page }) => {
  const loginPage = new LoginPage(page);

  await loginPage.navigate();

  await loginPage.login("invalid-user@example.com", "SomePassword123!");

  await expect(page).not.toHaveURL(/\/dashboard/);

  console.log("Invalid email was rejected.");
});

// Validation test: Attempts login with empty credentials and verifies the user remains outside the dashboard.
/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Unauthenticated or framework scenario; see its Playwright project
 * Module: Authentication
 * Objective: Verify Empty credentials should not allow login using the explicit actions and assertions in this test.
 * Steps: Follow the Empty credentials should not allow login flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected.
 * Data Safety: Keep this scenario read-only or limited to local authentication state; do not make persistent business-data changes.
 */
test("Empty credentials should not allow login", async ({ page }) => {
  const loginPage = new LoginPage(page);

  await loginPage.navigate();

  await loginPage.signInButton.click();

  // Browser should remain on the login page
  await expect(page).not.toHaveURL(/\/dashboard/);

  console.log("Empty credentials were rejected.");
});
