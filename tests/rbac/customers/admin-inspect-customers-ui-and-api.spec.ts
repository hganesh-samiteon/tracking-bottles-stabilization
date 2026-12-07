import { test, expect } from "../../../helpers/auth.fixture";

test.use({
  authRole: "admin",
});

test("Admin - inspect Customers UI and API", async ({ page }) => {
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
    const url = response.url();

    if (url.includes("/api/proxy/")) {
      requests.push({
        method: response.request().method(),
        endpoint: new URL(url).pathname + new URL(url).search,
        status: response.status(),
      });
    }
  });

  // Capture the API response while navigating.
  const customerResponsePromise = page.waitForResponse(
    (response) =>
      response.url().includes("/api/proxy/customers") &&
      response.request().method() === "GET",
  );

  await page
    .getByRole("button", {
      name: "Customers",
      exact: true,
    })
    .click();

  const customerResponse = await customerResponsePromise;

  await expect(page).toHaveURL(/section=Customers/);

  console.log("\n========== CUSTOMERS API ==========");
  console.table(requests);

  console.log("\n========== CUSTOMERS UI ==========");

  const buttons = await page.getByRole("button").evaluateAll((elements) =>
    elements
      .filter((element) => element.getClientRects().length > 0)
      .map((element) => ({
        text: element.textContent?.trim() ?? "",
        ariaLabel: element.getAttribute("aria-label"),
        disabled: (element as HTMLButtonElement).disabled,
      })),
  );

  console.table(buttons);

  const table = page.getByRole("table");

  if (await table.count()) {
    console.log(
      "Table headers:",
      await table.getByRole("columnheader").allTextContents(),
    );

    console.log("Table rows:", await table.locator("tbody tr").count());
  }

  console.log("Customers API status:", customerResponse.status());
});

