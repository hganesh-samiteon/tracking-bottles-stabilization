import { test, expect } from "../../../helpers/auth.fixture";

test.use({
  authRole: "admin",
});

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: RBAC
 * Objective: Verify discover Products API requests using the explicit actions and assertions in this test.
 * Steps: Follow the discover Products API requests flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - discover Products API requests", async ({ page }) => {
  await page.goto("/dashboard");

  await expect(page).toHaveURL(/\/dashboard/);

  await expect(
    page.getByRole("button", {
      name: "Assets",
      exact: true,
    }),
  ).toBeVisible({ timeout: 15000 });

  console.log("Admin authenticated session reused successfully.");

  const requests: {
    method: string;
    url: string;
    status: number;
  }[] = [];

  page.on("response", (response) => {
    const request = response.request();

    if (response.url().includes("/api/proxy/")) {
      requests.push({
        method: request.method(),
        url: response.url(),
        status: response.status(),
      });
    }
  });

  await page
    .getByRole("button", {
      name: "Products",
      exact: true,
    })
    .click();

  await expect(page).toHaveURL(/view=Product/);

  await page.waitForTimeout(2000);

  console.log("\n========== PRODUCTS API REQUESTS ==========");
  console.table(requests);
});

