import { test, expect } from "../../../helpers/auth.fixture";

test.use({
  authRole: "admin",
});

test("Admin - inspect Asset Address Transfer table", async ({ page }) => {
  await page.goto("/dashboard");

  await expect(page).toHaveURL(/\/dashboard/);

  await expect(
    page.getByRole("button", {
      name: "Assets",
      exact: true,
    }),
  ).toBeVisible({ timeout: 15000 });

  console.log("Admin authenticated session reused successfully.");

  // Open Customers
  await page
    .getByRole("button", {
      name: "Customers",
      exact: true,
    })
    .click();

  // Capture the API response while navigating
  const responsePromise = page.waitForResponse(
    (response) =>
      response
        .url()
        .includes("/api/proxy/customers/with-customer-asset-counts") &&
      response.request().method() === "GET",
  );

  await page
    .getByRole("button", {
      name: "Asset Address Transfer",
      exact: true,
    })
    .click();

  const response = await responsePromise;

  expect(response.status()).toBe(200);

  const table = page.getByRole("table");

  await expect(table).toBeVisible();

  const headers = await table.getByRole("columnheader").allTextContents();

  const rows = await table.locator("tbody tr").evaluateAll((elements) =>
    elements.slice(0, 5).map((row) => ({
      text: row.textContent?.trim(),
      cursor: window.getComputedStyle(row).cursor,
      role: row.getAttribute("role"),
      buttons: Array.from(row.querySelectorAll("button")).map((button) => ({
        text: button.textContent?.trim(),
        ariaLabel: button.getAttribute("aria-label"),
      })),
      links: Array.from(row.querySelectorAll("a")).map((link) => ({
        text: link.textContent?.trim(),
        href: link.getAttribute("href"),
      })),
    })),
  );

  console.log("\n========== ASSET TRANSFER TABLE ==========");
  console.log("Headers:", headers);
  console.log("Rows:", JSON.stringify(rows, null, 2));

  const rowCount = await table.locator("tbody tr").count();

  console.log("Total visible rows:", rowCount);
});

