import { test, expect } from "../../../helpers/auth.fixture";

test.use({
  authRole: "admin",
});

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: RBAC
 * Objective: Verify inspect Asset Address Transfer using the explicit actions and assertions in this test.
 * Steps: Follow the inspect Asset Address Transfer flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - inspect Asset Address Transfer", async ({ page }) => {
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

  // Open Customers
  await page
    .getByRole("button", {
      name: "Customers",
      exact: true,
    })
    .click();

  // Open Asset Address Transfer
  await page
    .getByRole("button", {
      name: "Asset Address Transfer",
      exact: true,
    })
    .click();

  // Allow the screen's initial requests to settle
  await page.waitForLoadState("networkidle");

  console.log("\n========== ASSET ADDRESS TRANSFER ==========");
  console.log("Current URL:", page.url());

  console.log("\n========== API REQUESTS ==========");
  console.table(requests);

  const buttons = await page.getByRole("button").evaluateAll((elements) =>
    elements
      .filter((element) => element.getClientRects().length > 0)
      .map((element) => ({
        text: element.textContent?.trim() ?? "",
        ariaLabel: element.getAttribute("aria-label"),
        disabled: (element as HTMLButtonElement).disabled,
      })),
  );

  console.log("\n========== UI BUTTONS ==========");
  console.table(buttons);

  const inputs = await page
    .locator("input, select, textarea")
    .evaluateAll((elements) =>
      elements.map((element) => ({
        tag: element.tagName,
        placeholder: element.getAttribute("placeholder"),
        name: element.getAttribute("name"),
        type: element.getAttribute("type"),
      })),
    );

  console.log("\n========== FORM FIELDS ==========");
  console.table(inputs);
});

