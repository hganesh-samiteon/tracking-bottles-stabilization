import { test as setup, expect } from "@playwright/test";
import { LoginPage } from "../../pages/LoginPage";
import { completeDriverTruckSelection } from "../../helpers/driver-session.helper";
const authRoles = [
  {
    role: "Admin",
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
    authFile: "playwright/.auth/admin.json",
  },
  {
    role: "Branch Manager",
    email: process.env.BRANCH_MANAGER_EMAIL,
    password: process.env.BRANCH_MANAGER_PASSWORD,
    authFile: "playwright/.auth/branch-manager.json",
  },
  {
    role: "Driver",
    email: process.env.DRIVER_EMAIL,
    password: process.env.DRIVER_PASSWORD,
    authFile: "playwright/.auth/driver.json",
  },
  {
    role: "SuperAdmin",
    email: process.env.SUPER_ADMIN_EMAIL,
    password: process.env.SUPER_ADMIN_PASSWORD,
    authFile: "playwright/.auth/super-admin.json",
  },
];

for (const authRole of authRoles) {
/**
 * Test ID: Each scenario's original ID appears in its generated title and source data
 * Role: Parameterized; each case uses the role stated by its scenario data (Admin, Branch Manager, Driver, SuperAdmin)
 * Module: Authentication Setup
 * Objective: Exercise each generated case using its scenario data while preserving the original ID, role, inputs, and assertions.
 * Steps: Apply each scenario data record's role, identifier, description, and inputs to the shared test flow.
 * Expected Result: Each generated case satisfies the assertions for its declared scenario data; an intercepted request does not imply persistence.
 * Data Safety: Keep this scenario read-only or limited to local authentication state; do not make persistent business-data changes.
 */
  setup(`Authenticate ${authRole.role}`, async ({ page }) => {
    console.log(
      `\n========== AUTHENTICATE ${authRole.role.toUpperCase()} ==========`,
    );

    // Validate environment variables
    if (!authRole.email || !authRole.password) {
      throw new Error(`Missing credentials for ${authRole.role}`);
    }

    const loginPage = new LoginPage(page);

    await loginPage.navigate();

    await loginPage.login(authRole.email, authRole.password);

    await expect(page).toHaveURL(/\/dashboard/);

    // Wait for authentication token
    await expect
      .poll(async () => {
        return page.evaluate(() =>
          Boolean(localStorage.getItem("access_token")),
        );
      })
      .toBe(true);
    // Handle Driver-specific authentication flow
    if (authRole.role === "Driver") {
      await completeDriverTruckSelection(page);
    }
    // Wait for authenticated application UI
    await expect(
      page.getByRole("button", {
        name: "Assets",
        exact: true,
      }),
    ).toBeVisible();

    // Save authenticated browser state
    await page.context().storageState({
      path: authRole.authFile,
    });

    console.log(`${authRole.role} authentication: PASSED`);

    console.log("Authentication state saved:", authRole.authFile);
  });
}
