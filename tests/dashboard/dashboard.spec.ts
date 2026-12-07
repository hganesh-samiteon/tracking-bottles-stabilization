import { test, expect } from "../../helpers/auth.fixture";
import { DashboardPage } from "../../pages/DashboardPage";

test.use({
  authRole: "branchManager",
});

// Dashboard test: Verifies the branch manager dashboard loads successfully.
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
