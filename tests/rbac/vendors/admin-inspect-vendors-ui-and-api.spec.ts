import { test, expect } from "../../../helpers/auth.fixture";

test.use({
  authRole: "admin",
});

test("Admin - inspect Vendors UI and API", async ({ page }) => {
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

  const vendorsResponsePromise = page.waitForResponse(
    (response) =>
      response.url().includes("/api/proxy/") &&
      (response.url().includes("vendor") ||
        response.url().includes("partnerTypeVendor=true")) &&
      response.request().method() === "GET",
  );

  await page
    .getByRole("button", {
      name: "Vendors",
      exact: true,
    })
    .click();

  const response = await vendorsResponsePromise;

  await expect(page).toHaveURL(/section=Vendors/);

  console.log("\n========== VENDORS API ==========");
  console.table(requests);

  console.log("\n========== VENDORS UI ==========");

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

  console.log("Vendors API status:", response.status());
});

