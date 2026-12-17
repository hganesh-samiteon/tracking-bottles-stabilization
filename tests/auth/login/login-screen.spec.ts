import { test, expect } from "@playwright/test";

// UI test: Verifies the login page shows the heading, email and password fields, forgot-password link, and sign-in button.
/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Unauthenticated or framework scenario; see its Playwright project
 * Module: Authentication
 * Objective: Verify login screen should display all required elements using the explicit actions and assertions in this test.
 * Steps: Follow the login screen should display all required elements flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep this scenario read-only or limited to local authentication state; do not make persistent business-data changes.
 */
test("login screen should display all required elements", async ({ page }) => {
  await page.goto("/");

  // Verify page heading
  await expect(
    page.getByRole("heading", { name: "Sign in to your account" }),
  ).toBeVisible();

  // Verify email and password fields
  await expect(page.getByLabel("Email")).toBeVisible();

  await expect(page.getByLabel("Password")).toBeVisible();

  // Verify forgot password link
  await expect(
    page.getByText("Forgot password?", { exact: true }),
  ).toBeVisible();

  // Verify sign-in button
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
});
