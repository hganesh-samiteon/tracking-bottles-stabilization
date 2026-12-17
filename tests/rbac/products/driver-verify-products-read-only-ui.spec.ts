import { test, expect } from "../../../helpers/auth.fixture";

test.use({
  authRole: "driver",
});

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Driver
 * Module: RBAC
 * Objective: Verify verify Products read-only UI using the explicit actions and assertions in this test.
 * Steps: Follow the verify Products read-only UI flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Driver - verify Products read-only UI", async ({ page }) => {
  await page.goto("/dashboard");

  await expect(page).toHaveURL(/\/dashboard/);

  await expect(
    page.getByRole("button", {
      name: "Assets",
      exact: true,
    }),
  ).toBeVisible({ timeout: 15000 });

  await expect(
    page.getByRole("heading", {
      name: "Select Truck",
      exact: true,
    }),
  ).toBeHidden();

  console.log(
    "Driver authenticated session reused successfully.",
  );

  // Navigate to Products
  await page
    .getByRole("button", {
      name: "Products",
      exact: true,
    })
    .click();

  await expect(page).toHaveURL(/view=Product/);

  // Verify Products table
  const table = page.getByRole("table");

  await expect(table).toBeVisible();

  // Verify column headers
  const expectedHeaders = [
    "Product Name",
    "SKU Code",
    "Category",
    "Type",
    "UOM",
  ];

  for (const header of expectedHeaders) {
    await expect(
      table.getByRole("columnheader", { name: header }),
    ).toBeVisible();
  }

  // Inspect action buttons within Products content
  const productActions = await table.locator("button").allTextContents();

  console.log("\n========== DRIVER PRODUCTS UI ==========");
  console.log("Table visible: true");
  console.log("Table action buttons:", productActions);

  // Driver should not have editing controls in product rows
  await expect(
    table.getByRole("button", {
      name: /edit|delete|remove/i,
    }),
  ).toHaveCount(0);
});
``;
