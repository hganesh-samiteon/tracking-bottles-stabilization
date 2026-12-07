import { test, expect } from "@playwright/test";

test("Admin - verify authenticated Assets access", async ({ page }) => {
  console.log("\n========== AUTHENTICATION REUSE ==========");

  // Directly navigate to dashboard without login
  await page.goto("/dashboard");

  await expect(page).toHaveURL(/\/dashboard/);

  // Verify stored authentication token
  const hasToken = await page.evaluate(() =>
    Boolean(localStorage.getItem("access_token")),
  );

  expect(hasToken).toBe(true);

  console.log("Authentication token available:", hasToken);

  // Verify authenticated dashboard access
  const assetsButton = page.getByRole("button", {
    name: "Assets",
    exact: true,
  });

  await expect(assetsButton).toBeVisible();

  console.log("Dashboard access: PASSED");

  // Capture Assets API response
  const assetsResponsePromise = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === "/api/proxy/assets" &&
      response.request().method() === "GET",
  );

  // Navigate to Assets
  await assetsButton.click();

  const response = await assetsResponsePromise;

  expect(response.status()).toBe(200);

  await expect(page).toHaveURL(/section=Assets/);

  const table = page.getByRole("table");

  await expect(table).toBeVisible();

  await expect(
    table.getByRole("columnheader", {
      name: "Serial Number",
      exact: true,
    }),
  ).toBeVisible();

  console.log("Assets API status:", response.status());

  console.log("Asset table rows:", await table.locator("tbody tr").count());

  console.log("Assets access: PASSED");

  console.log("Manual login performed: NO");

  console.log("\nAuthentication state reuse: PASSED");
});

const assetStatusCases = [
  "In House",
  "In Transit",
  "Loaded",
  "Refilling",
  "With Customer",
  "Lost",
  "Damaged",
  "Condemned",
];

for (const status of assetStatusCases) {
  test(`Admin - validate Asset Status filter - ${status}`, async ({ page }) => {
    await page.goto("/dashboard");

    await expect(page).toHaveURL(/\/dashboard/);

    await expect(
      page.getByRole("button", {
        name: "Assets",
        exact: true,
      }),
    ).toBeVisible();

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

    console.log(
      `\n========== STATUS FILTER: ${status.toUpperCase()} ==========`,
    );

    // Open Filters panel
    await page
      .getByRole("button", {
        name: "Filters",
        exact: true,
      })
      .click();

    await expect(
      page.getByText("Filter Assets", { exact: true }),
    ).toBeVisible();

    // Use our corrected dropdown locator
    const statusDropdown = page
      .getByRole("combobox")
      .filter({ hasText: "All Statuses" });

    await expect(statusDropdown).toBeVisible();

    await statusDropdown.click();

    // Select the current test status
    await page
      .getByRole("option", {
        name: status,
        exact: true,
      })
      .click();

    const filteredResponsePromise = page.waitForResponse((response) => {
      const url = new URL(response.url());

      return (
        url.pathname === "/api/proxy/assets" &&
        url.searchParams.has("status") &&
        response.request().method() === "GET"
      );
    });

    await page
      .getByRole("button", {
        name: "Apply Filters",
        exact: true,
      })
      .click();

    const response = await filteredResponsePromise;

    expect(response.status()).toBe(200);

    const url = new URL(response.url());

    console.log("Selected status:", status);
    console.log("API status:", response.status());
    console.log("API filter parameter:", url.searchParams.get("status"));

    // Read the API response
    const responseBody = await response.json();

    console.log("Response structure:", Object.keys(responseBody));

    // Wait for the filtered results or empty state
    const statusCells = table.locator("tbody tr td:nth-child(8)");

    const emptyState = table.getByText("No Data Available", { exact: true });

    await expect
      .poll(
        async () => {
          if (await emptyState.isVisible()) {
            return true;
          }

          const values = await statusCells.allTextContents();

          return (
            values.length > 0 &&
            values.every(
              (value) => value.trim().toLowerCase() === status.toLowerCase(),
            )
          );
        },
        { timeout: 15000 },
      )
      .toBe(true);

    if (await emptyState.isVisible()) {
      console.log("Matching records: 0");
      console.log("Empty state displayed");
      console.log("Data-level status validation: NOT COVERED");
    } else {
      const statuses = await statusCells.allTextContents();

      expect(statuses.length).toBeGreaterThan(0);

      for (const value of statuses) {
        expect(value.trim().toLowerCase()).toBe(status.toLowerCase());
      }

      console.log("Matching visible records:", statuses.length);
      console.log("Returned statuses:", statuses);
      console.log("Data-level status validation: PASSED");
    }

    console.log(`${status} filter UI validation: PASSED`);
  });
}
