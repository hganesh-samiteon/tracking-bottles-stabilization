import { test, expect } from "@playwright/test";
import { LoginPage } from "../../../pages/LoginPage";

const roles = [
  {
    role: "Branch Manager",
    email: process.env.BRANCH_MANAGER_EMAIL!,
    password: process.env.BRANCH_MANAGER_PASSWORD!,
  },
  {
    role: "Admin",
    email: process.env.ADMIN_EMAIL!,
    password: process.env.ADMIN_PASSWORD!,
  },
  {
    role: "Driver",
    email: process.env.DRIVER_EMAIL!,
    password: process.env.DRIVER_PASSWORD!,
  },
  {
    role: "SuperAdmin",
    email: process.env.SUPER_ADMIN_EMAIL!,
    password: process.env.SUPER_ADMIN_PASSWORD!,
  },
];

for (const user of roles) {
  // Parameterized login test: Runs the login and dashboard-navigation check for this configured role.
/**
 * Test ID: Each scenario's original ID appears in its generated title and source data
 * Role: Parameterized; each case uses the role stated by its scenario data (Branch Manager, Admin, Driver, SuperAdmin)
 * Module: Authentication
 * Objective: Exercise each generated case using its scenario data while preserving the original ID, role, inputs, and assertions.
 * Steps: Apply each scenario data record's role, identifier, description, and inputs to the shared test flow.
 * Expected Result: Each generated case satisfies the assertions for its declared scenario data; an intercepted request does not imply persistence.
 * Data Safety: Keep this scenario read-only or limited to local authentication state; do not make persistent business-data changes.
 */
  test(`${user.role} should be able to sign in`, async ({ page }) => {
    const loginPage = new LoginPage(page);

    expect(user.email).toBeTruthy();
    expect(user.password).toBeTruthy();
    await loginPage.navigate();
    await loginPage.login(user.email, user.password);

    // Wait for login processing
    await page.waitForTimeout(3000);

    console.log("Testing role:", user.role);
    console.log("Current URL:", page.url());

    console.log(
      "Page content:",
      (await page.locator("body").innerText()).slice(0, 2000),
    );

    await page.screenshot({
      path: `test-results/${user.role.replace(/\s+/g, "-")}-login.png`,
      fullPage: true,
    });

    await expect(page).toHaveURL(/\/dashboard/);

    console.log(`${user.role} login successful`);
  });
}
