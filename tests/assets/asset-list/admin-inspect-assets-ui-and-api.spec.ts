import { test, expect } from "../../../helpers/auth.fixture";

test.use({
  authRole: "admin",
});

test("Admin - inspect Assets UI and API", async ({ page }) => {
  // Reuse the saved Admin authentication session.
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

  // Capture API responses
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

  const assetsResponsePromise = page.waitForResponse((response) => {
    const url = new URL(response.url());

    return (
      url.pathname === "/api/proxy/assets" &&
      response.request().method() === "GET"
    );
  });

  // Navigate to Assets
  await page
    .getByRole("button", {
      name: "Assets",
      exact: true,
    })
    .click();

  const response = await assetsResponsePromise;

  expect(response.status()).toBe(200);

  await expect(page).toHaveURL(/section=Assets/);

  const table = page.getByRole("table");

  await expect(table).toBeVisible();

  console.log("\n========== ASSETS API ==========");

  console.table(requests);

  // Inspect available UI controls
  console.log("\n========== ASSETS UI BUTTONS ==========");

  const buttons = await page.getByRole("button").evaluateAll((elements) =>
    elements
      .filter((element) => element.getClientRects().length > 0)
      .map((element) => ({
        text: element.textContent?.trim() ?? "",
        ariaLabel: element.getAttribute("aria-label"),
        title: element.getAttribute("title"),
        disabled:
          element.matches(":disabled") ||
          element.getAttribute("aria-disabled") === "true",
      })),
  );

  console.table(buttons);

  // Inspect table structure
  console.log("\n========== ASSETS TABLE ==========");

  console.log(
    "Table headers:",
    await table.getByRole("columnheader").allTextContents(),
  );

  console.log("Visible rows:", await table.locator("tbody tr").count());

  // Inspect search and filter controls
  console.log("\n========== ASSETS INPUTS ==========");

  const inputs = await page.locator("input, select").evaluateAll((elements) =>
    elements
      .filter((element) => element.getClientRects().length > 0)
      .map((element) => ({
        tag: element.tagName,
        type: element.getAttribute("type"),
        placeholder: element.getAttribute("placeholder"),
        name: element.getAttribute("name"),
        ariaLabel: element.getAttribute("aria-label"),
      })),
  );

  console.table(inputs);

  // Inspect actions in first three rows
  console.log("\n========== ASSET ROW ACTIONS ==========");

  const rowActions = await table.locator("tbody tr").evaluateAll((rows) =>
    rows.slice(0, 3).map((row, index) => ({
      row: index + 1,
      actions: Array.from(row.querySelectorAll('button, [role="button"]')).map(
        (element) => ({
          text: element.textContent?.trim(),
          ariaLabel: element.getAttribute("aria-label"),
          title: element.getAttribute("title"),
          disabled:
            element.matches(":disabled") ||
            element.getAttribute("aria-disabled") === "true",
          icons: Array.from(element.querySelectorAll("svg")).map((svg) =>
            svg.getAttribute("class"),
          ),
        }),
      ),
    })),
  );

  console.log(JSON.stringify(rowActions, null, 2));

  console.log("\nAssets API status:", response.status());
});
