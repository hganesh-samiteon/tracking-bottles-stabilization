import { test, expect } from "../../../helpers/auth.fixture";

test.use({
  authRole: "admin",
});

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Assets
 * Objective: Verify verify Asset search functionality using the explicit actions and assertions in this test.
 * Steps: Follow the verify Asset search functionality flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - verify Asset search functionality", async ({ page }) => {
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

  const firstRow = rows.first();

  await expect(firstRow.locator("td").nth(1)).toBeVisible();

  // Extract existing asset data
  const serialNumber = (await firstRow.locator("td").nth(0).innerText()).trim();

  const barcode = (await firstRow.locator("td").nth(1).innerText()).trim();

  expect(serialNumber).not.toBe("");
  expect(barcode).not.toBe("");

  const searchInput = page.getByPlaceholder("Search barcode, serial no", {
    exact: true,
  });

  await expect(searchInput).toBeVisible();

  console.log("\n========== ASSET SEARCH TEST ==========");

  console.log("Initial row count:", await rows.count());
  console.log("Selected serial number:", serialNumber);
  console.log("Selected barcode:", barcode);

  // Scenario 1: Search by serial number
  await test.step("Search by serial number", async () => {
    await searchInput.fill(serialNumber);

    await expect
      .poll(
        async () => {
          const values = await rows.evaluateAll((elements) =>
            elements.map(
              (row) => row.querySelector("td")?.textContent?.trim() ?? "",
            ),
          );

          return (
            values.length > 0 &&
            values.every((value) =>
              value.toLowerCase().includes(serialNumber.toLowerCase()),
            )
          );
        },
        { timeout: 15000 },
      )
      .toBe(true);

    console.log("Serial number search: PASSED");
    console.log("Matching rows:", await rows.count());
  });

  // Scenario 2: Search by barcode
  await test.step("Search by barcode", async () => {
    await searchInput.fill(barcode);

    await expect
      .poll(
        async () => {
          const values = await rows.evaluateAll((elements) =>
            elements.map(
              (row) => row.querySelectorAll("td")[1]?.textContent?.trim() ?? "",
            ),
          );

          return (
            values.length > 0 &&
            values.every((value) =>
              value.toLowerCase().includes(barcode.toLowerCase()),
            )
          );
        },
        { timeout: 15000 },
      )
      .toBe(true);

    console.log("Barcode search: PASSED");
    console.log("Matching rows:", await rows.count());
  });

  // Scenario 3: Search for nonexistent asset
  await test.step("Search for nonexistent asset", async () => {
    const invalidSearch = `NONEXISTENT-${Date.now()}`;

    await searchInput.fill(invalidSearch);

    await expect
      .poll(
        async () => {
          return rows.evaluateAll(
            (elements) =>
              elements.filter((row) => row.querySelectorAll("td").length >= 9)
                .length,
          );
        },
        { timeout: 15000 },
      )
      .toBe(0);

    console.log("Nonexistent asset search: PASSED");
    console.log("Table content:", await table.innerText());
  });

  // Scenario 4: Clear search
  await test.step("Clear search and restore asset list", async () => {
    await searchInput.clear();

    await expect(rows.first().locator("td").nth(1)).toBeVisible({
      timeout: 15000,
    });

    await expect(searchInput).toHaveValue("");

    console.log("Clear search: PASSED");
    console.log("Restored row count:", await rows.count());
  });

  console.log("\nAsset search validation: PASSED");
});
