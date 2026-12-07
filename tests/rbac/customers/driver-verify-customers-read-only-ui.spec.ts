import { test, expect } from "../../../helpers/auth.fixture";

test.use({
  authRole: "driver",
});

test("Driver - verify Customers read-only UI", async ({ page }) => {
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

  const responsePromise = page.waitForResponse(
    (response) =>
      response.url().includes("/api/proxy/customers?") &&
      response.request().method() === "GET",
  );

  await page
    .getByRole("button", {
      name: "Customers",
      exact: true,
    })
    .click();

  const response = await responsePromise;

  expect(response.status()).toBe(200);

  const table = page.getByRole("table");

  await expect(table).toBeVisible();

  const expectedHeaders = [
    "Customer Name",
    "City",
    "Contact Person",
    "Phone",
    "Type",
  ];

  for (const header of expectedHeaders) {
    await expect(
      table.getByRole("columnheader", { name: header }),
    ).toBeVisible();
  }

  const rowCount = await table.locator("tbody tr").count();

  const rowActions = await table.locator("button").evaluateAll((buttons) =>
    buttons.map((button) => ({
      text: button.textContent?.trim(),
      ariaLabel: button.getAttribute("aria-label"),
      title: button.getAttribute("title"),
    })),
  );

  console.log("\n========== DRIVER CUSTOMERS UI ==========");
  console.log("API Status:", response.status());
  console.log("Rows:", rowCount);
  console.log("Row Actions:", JSON.stringify(rowActions, null, 2));

  await expect(
    table.getByRole("button", {
      name: /edit|delete|remove/i,
    }),
  ).toHaveCount(0);
});

