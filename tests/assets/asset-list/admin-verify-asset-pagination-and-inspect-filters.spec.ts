import { test, expect } from "../../../helpers/auth.fixture";

test.use({
  authRole: "admin",
});

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Assets
 * Objective: Verify verify Asset pagination and inspect filters using the explicit actions and assertions in this test.
 * Steps: Follow the verify Asset pagination and inspect filters flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - verify Asset pagination and inspect filters", async ({
  page,
}) => {
  await page.goto("/dashboard");

  await expect(page).toHaveURL(/\/dashboard/);

  await expect(
    page.getByRole("button", {
      name: "Assets",
      exact: true,
    }),
  ).toBeVisible({ timeout: 15000 });

  console.log("Admin authenticated session reused successfully.");

  const initialResponsePromise = page.waitForResponse((response) => {
    const url = new URL(response.url());

    return (
      url.pathname === "/api/proxy/assets" &&
      url.searchParams.get("page") === "1" &&
      response.request().method() === "GET"
    );
  });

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

  const serialNumbers = rows.locator("td:first-child");

  console.log("\n========== ASSET PAGINATION ==========");

  // Scenario 1: Validate default page size
  await test.step("Verify default page size", async () => {
    const url = new URL(initialResponse.url());

    expect(url.searchParams.get("page")).toBe("1");
    expect(url.searchParams.get("limit")).toBe("10");

    await expect(rows).toHaveCount(10);

    console.log("Default page:", url.searchParams.get("page"));
    console.log("Default page size:", url.searchParams.get("limit"));
    console.log("Default pagination: PASSED");
  });

  const pageOneSerials = await serialNumbers.allTextContents();

  console.log("Page 1 serial numbers:", pageOneSerials);

  // Scenario 2: Navigate to page 2
  await test.step("Navigate to page 2", async () => {
    const pageTwoResponsePromise = page.waitForResponse((response) => {
      const url = new URL(response.url());

      return (
        url.pathname === "/api/proxy/assets" &&
        url.searchParams.get("page") === "2" &&
        response.request().method() === "GET"
      );
    });

    await page
      .getByRole("button", {
        name: "2",
        exact: true,
      })
      .click();

    const response = await pageTwoResponsePromise;

    expect(response.status()).toBe(200);

    await expect(rows).toHaveCount(10);

    await expect
      .poll(async () => {
        const currentSerials = await serialNumbers.allTextContents();

        return JSON.stringify(currentSerials);
      })
      .not.toBe(JSON.stringify(pageOneSerials));

    const pageTwoSerials = await serialNumbers.allTextContents();

    console.log("Page 2 API status:", response.status());
    console.log("Page 2 serial numbers:", pageTwoSerials);

    expect(pageTwoSerials).not.toEqual(pageOneSerials);

    console.log("Page 2 navigation: PASSED");
  });

  // Scenario 3: Return to page 1
  await test.step("Return to page 1", async () => {
    const pageOneResponsePromise = page.waitForResponse((response) => {
      const url = new URL(response.url());

      return (
        url.pathname === "/api/proxy/assets" &&
        url.searchParams.get("page") === "1" &&
        response.request().method() === "GET"
      );
    });

    await page
      .getByRole("button", {
        name: "1",
        exact: true,
      })
      .click();

    const response = await pageOneResponsePromise;

    expect(response.status()).toBe(200);

    await expect
      .poll(async () => {
        return serialNumbers.allTextContents();
      })
      .toEqual(pageOneSerials);

    console.log("Page 1 restoration: PASSED");
  });

  console.log("Asset pagination validation: PASSED");

  // Scenario 4: Inspect Filters panel
  await test.step("Inspect available Asset filters", async () => {
    await page
      .getByRole("button", {
        name: "Filters",
        exact: true,
      })
      .click();

    console.log("\n========== ASSET FILTER CONTROLS ==========");

    const controls = await page
      .locator('input, select, button, [role="combobox"]')
      .evaluateAll((elements) =>
        elements
          .filter((element) => element.getClientRects().length > 0)
          .map((element) => ({
            tag: element.tagName,
            text: element.textContent?.trim() ?? "",
            role: element.getAttribute("role"),
            placeholder: element.getAttribute("placeholder"),
            ariaLabel: element.getAttribute("aria-label"),
            name: element.getAttribute("name"),
            type: element.getAttribute("type"),
          })),
      );

    console.table(controls);

    console.log("\n========== FILTER LABELS ==========");

    const labels = await page
      .locator("label")
      .evaluateAll((elements) =>
        elements
          .filter((element) => element.getClientRects().length > 0)
          .map((element) => element.textContent?.trim()),
      );

    console.log(labels);

    console.log("\n========== FILTER PANEL CONTENT ==========");

    console.log(await page.locator("body").innerText());
  });
});
