import { test, expect } from "@playwright/test";

// UI test: Verifies the login page shows the heading, email and password fields, forgot-password link, and sign-in button.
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
