import { test, expect } from "../../../helpers/auth.fixture";

test.use({
  authRole: "admin",
});

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: RBAC
 * Objective: Verify inspect Vendors UI and API using the explicit actions and assertions in this test.
 * Steps: Follow the inspect Vendors UI and API flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - inspect Vendors UI and API", async ({ page }) => {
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
    endpoint: string;
    status: number;
  }[] = [];

  page.on("response", (response) => {
    if (response.url().includes("/api/proxy/")) {
      const url = new URL(response.url());

      requests.push({
        method: response.request().method(),
        endpoint: url.pathname + url.search,
        status: response.status(),
      });
    }
  });

  const vendorsResponsePromise = page.waitForResponse(
    (response) =>
      response.url().includes("/api/proxy/") &&
      (response.url().includes("vendor") ||
        response.url().includes("partnerTypeVendor=true")) &&
      response.request().method() === "GET",
  );

  await page
    .getByRole("button", {
      name: "Vendors",
      exact: true,
    })
    .click();

  const response = await vendorsResponsePromise;

  await expect(page).toHaveURL(/section=Vendors/);

  console.log("\n========== VENDORS API ==========");
  console.table(requests);

  console.log("\n========== VENDORS UI ==========");

  const buttons = await page.getByRole("button").evaluateAll((elements) =>
    elements
      .filter((element) => element.getClientRects().length > 0)
      .map((element) => ({
        text: element.textContent?.trim() ?? "",
        ariaLabel: element.getAttribute("aria-label"),
        disabled: (element as HTMLButtonElement).disabled,
      })),
  );

  console.table(buttons);

  const table = page.getByRole("table");

  if (await table.count()) {
    console.log(
      "Table headers:",
      await table.getByRole("columnheader").allTextContents(),
    );

    console.log("Table rows:", await table.locator("tbody tr").count());
  }

  console.log("Vendors API status:", response.status());
});

