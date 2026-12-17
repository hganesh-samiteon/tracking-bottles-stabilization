import { test, expect } from "../../../helpers/auth.fixture";

test.use({
  authRole: "admin",
});

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: RBAC
 * Objective: Verify inspect Products table structure using the explicit actions and assertions in this test.
 * Steps: Follow the inspect Products table structure flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - inspect Products table structure", async ({ page }) => {
  await page.goto("/dashboard");

  await expect(page).toHaveURL(/\/dashboard/);

  await expect(
    page.getByRole("button", {
      name: "Assets",
      exact: true,
    }),
  ).toBeVisible({ timeout: 15000 });

  console.log("Admin authenticated session reused successfully.");

  await page
    .getByRole("button", {
      name: "Products",
      exact: true,
    })
    .click();

  await expect(page).toHaveURL(/view=Product/);

  // Wait for product data to load
  await page
    .waitForResponse(
      (response) =>
        response.url().includes("/api/proxy/products?") &&
        response.status() === 200,
    )
    .catch(() => null);

  const tableInfo = await page.evaluate(() => {
    const table = document.querySelector("table");

    if (!table) {
      return {
        tableFound: false,
        headers: [],
        rows: [],
      };
    }

    const headers = Array.from(table.querySelectorAll("thead th")).map((th) =>
      th.textContent?.trim(),
    );

    const rows = Array.from(table.querySelectorAll("tbody tr"))
      .slice(0, 3)
      .map((row) => ({
        text: row.textContent?.trim(),
        clickable:
          row.hasAttribute("onclick") ||
          row.getAttribute("role") === "button" ||
          window.getComputedStyle(row).cursor === "pointer",
        buttons: Array.from(row.querySelectorAll("button")).map((button) => ({
          text: button.textContent?.trim(),
          ariaLabel: button.getAttribute("aria-label"),
          title: button.getAttribute("title"),
        })),
      }));

    return {
      tableFound: true,
      headers,
      rows,
    };
  });

  console.log("\n========== PRODUCTS TABLE STRUCTURE ==========");
  console.log(JSON.stringify(tableInfo, null, 2));

  expect(tableInfo.tableFound).toBe(true);
});

