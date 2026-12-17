import { test, expect } from "../../helpers/auth.fixture";

test.use({
  authRole: "driver",
});

// Scope baseline test: Checks a driver's profile and
// warehouse-scoped dashboard API response without
// enforcing uncertain warehouse policy.
/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Driver
 * Module: Dashboard
 * Objective: Verify Driver dashboard warehouse scope - baseline using the explicit actions and assertions in this test.
 * Steps: Follow the Driver dashboard warehouse scope - baseline flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Driver dashboard warehouse scope - baseline", async ({ page }) => {
  // Reuse saved Driver authentication.
  await page.goto("/dashboard");

  await expect(page).toHaveURL(/\/dashboard/);

  await expect(
    page.getByRole("button", {
      name: "Assets",
      exact: true,
    }),
  ).toBeVisible({ timeout: 15000 });

  // Verify truck selection is not required again.
  await expect(
    page.getByRole("heading", {
      name: "Select Truck",
      exact: true,
    }),
  ).toBeHidden();

  console.log("Driver authenticated session reused successfully.");

  const result = await page.evaluate(async () => {
    const token = localStorage.getItem("access_token");

    if (!token) {
      throw new Error("Access token missing");
    }

    const headers = {
      Authorization: `Bearer ${token}`,
    };

    const profileResponse = await fetch("/api/proxy/auth/me", {
      headers,
    });

    const profile = await profileResponse.json();

    const dashboardResponse = await fetch(
      "/api/proxy/reports/dashboard/summary?warehouseIds=6",
      { headers },
    );

    const dashboard = await dashboardResponse.json();

    return {
      profileStatus: profileResponse.status,
      role: profile.data?.role?.code,
      assignedWarehouseIds:
        profile.data?.warehouses?.map((w: { id: number }) => w.id) ?? [],
      dashboardStatus: dashboardResponse.status,
      returnedWarehouseIds: dashboard.data?.warehouseIds ?? [],
      assetTotal: dashboard.data?.assetTrends?.find(
        (trend: { range: string }) => trend.range === "7d",
      )?.total,
    };
  });

  expect(result.profileStatus).toBe(200);
  expect(result.role).toBe("DRIVER");

  console.log("\n========== DRIVER SCOPE BASELINE ==========");
  console.log(JSON.stringify(result, null, 2));

  // Observational baseline:
  // Do not enforce an unconfirmed warehouse access policy.
  expect([200, 403]).toContain(result.dashboardStatus);
});
