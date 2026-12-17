import { test, expect } from "../../helpers/auth.fixture";
import { DashboardPage } from "../../pages/DashboardPage";

test.use({
  authRole: "branchManager",
});

// Dashboard test: Verifies the branch manager dashboard loads successfully.
/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Branch Manager
 * Module: Dashboard
 * Objective: Verify Branch Manager dashboard should display correctly using the explicit actions and assertions in this test.
 * Steps: Follow the Branch Manager dashboard should display correctly flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Branch Manager dashboard should display correctly", async ({ page }) => {
  const dashboardPage = new DashboardPage(page);

  await page.goto("/dashboard");

  await expect(page).toHaveURL(/\/dashboard/);

  await expect(
    page.getByRole("button", {
      name: "Assets",
      exact: true,
    }),
  ).toBeVisible({ timeout: 15000 });

  console.log(
    "Branch Manager authenticated session reused successfully.",
  );

  await dashboardPage.verifyDashboardLoaded();

  console.log("Branch Manager dashboard verified successfully!");
});
