import { test, expect } from "../../../helpers/auth.fixture";

test.use({
  authRole: "admin",
});

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Assets
 * Objective: Verify verify Asset Status filter using the explicit actions and assertions in this test.
 * Steps: Follow the verify Asset Status filter flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - verify Asset Status filter", async ({ page }) => {
  await page.goto("/dashboard");

  await expect(page).toHaveURL(/\/dashboard/);

  await expect(
    page.getByRole("button", {
      name: "Assets",
      exact: true,
    }),
  ).toBeVisible({ timeout: 15000 });

  console.log("Admin authenticated session reused successfully.");

  const initialResponsePromise = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === "/api/proxy/assets" &&
      response.request().method() === "GET",
  );

  await page
    .getByRole("button", {
      name: "Assets",
      exact: true,
    })
    .click();

  const initialResponse = await initialResponsePromise;

  expect(initialResponse.status()).toBe(200);

  const table = page.getByRole("table");

  await expect(table).toBeVisible();

  const rows = table.locator("tbody tr");

  await expect(rows.first().locator("td").nth(7)).toBeVisible();

  const initialSerials = await rows.locator("td:first-child").allTextContents();

  console.log("\n========== ASSET STATUS FILTER ==========");

  // Open filter panel
  await page
    .getByRole("button", {
      name: "Filters",
      exact: true,
    })
    .click();

  await expect(page.getByText("Filter Assets", { exact: true })).toBeVisible();

  // Locate Status dropdown
  const statusDropdown = page
    .getByRole("combobox")
    .filter({ hasText: "All Statuses" });

  await expect(statusDropdown).toBeVisible();

  await statusDropdown.click();

  // Inspect available options
  const options = page.getByRole("option");

  console.log("Available status options:", await options.allTextContents());

  // Select In House
  await page
    .getByRole("option", {
      name: "In House",
      exact: true,
    })
    .click();

  // Capture filtered API response
  const filteredResponsePromise = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === "/api/proxy/assets" &&
      response.request().method() === "GET",
  );

  await page
    .getByRole("button", {
      name: "Apply Filters",
      exact: true,
    })
    .click();

  const filteredResponse = await filteredResponsePromise;

  expect(filteredResponse.status()).toBe(200);

  console.log("Filtered API:", filteredResponse.url());
  console.log("Filtered API status:", filteredResponse.status());

  // Validate Asset Status column
  await expect
    .poll(
      async () => {
        const statuses = await rows.evaluateAll((elements) =>
          elements
            .filter((row) => row.querySelectorAll("td").length >= 9)
            .map((row) => row.querySelectorAll("td")[7]?.textContent?.trim()),
        );

        return (
          statuses.length > 0 &&
          statuses.every((status) => status === "In House")
        );
      },
      { timeout: 15000 },
    )
    .toBe(true);

  console.log(
    "Filtered statuses:",
    await rows.locator("td:nth-child(8)").allTextContents(),
  );

  console.log("Status filter validation: PASSED");

  // Reopen Filters
  await page
    .getByRole("button", {
      name: /^Filters(?:\s+\d+)?$/,
      exact: true,
    })
    .click();

  // Reset filter
  await page
    .getByRole("button", {
      name: "Clear All",
      exact: true,
    })
    .click();

  const resetResponsePromise = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === "/api/proxy/assets" &&
      response.request().method() === "GET",
  );

  await page
    .getByRole("button", {
      name: "Apply Filters",
      exact: true,
    })
    .click();

  const resetResponse = await resetResponsePromise;

  expect(resetResponse.status()).toBe(200);

  // Verify original records are restored
  await expect
    .poll(
      async () => {
        return rows.locator("td:first-child").allTextContents();
      },
      { timeout: 15000 },
    )
    .toEqual(initialSerials);

  console.log("Reset API:", resetResponse.url());
  console.log("Clear All validation: PASSED");

  console.log("\nAsset Status filter test: PASSED");
});
