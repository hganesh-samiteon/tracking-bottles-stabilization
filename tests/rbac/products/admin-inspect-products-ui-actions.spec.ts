import { test, expect } from "../../../helpers/auth.fixture";

test.use({
  authRole: "admin",
});

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: RBAC
 * Objective: Verify inspect Products UI actions using the explicit actions and assertions in this test.
 * Steps: Follow the inspect Products UI actions flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - inspect Products UI actions", async ({ page }) => {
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

  // Wait until the Products API has loaded.
  await expect(page.getByRole("main")).toBeVisible();

  const buttons = await page.getByRole("button").evaluateAll((elements) =>
    elements
      .filter((element) => {
        const htmlElement = element as HTMLButtonElement;
        return htmlElement.getClientRects().length > 0;
      })
      .map((element) => ({
        text: element.textContent?.trim() ?? "",
        ariaLabel: element.getAttribute("aria-label"),
        title: element.getAttribute("title"),
        disabled: (element as HTMLButtonElement).disabled,
      })),
  );

  console.log("\n========== ADMIN PRODUCTS UI ACTIONS ==========");
  console.table(buttons);
});

