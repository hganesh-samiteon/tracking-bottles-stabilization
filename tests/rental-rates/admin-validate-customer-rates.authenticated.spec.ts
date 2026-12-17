import { test, expect, type Response } from "@playwright/test";
import { main, customers, validateCustomers } from "../../helpers/rental-rates.helper";
import { protectAssetEditRequests } from "../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });
test.describe.configure({ timeout: 90000 });

/**
 * Test ID: RR-12
 * Role: Admin
 * Module: Rental Rates
 * Objective: Verify RR-12 - Customer rate listing and API consistency using the explicit actions and assertions in this test.
 * Steps: Follow the RR-12 - Customer rate listing and API consistency flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - RR-12 - Customer rate listing and API consistency", async ({
  page,
}) => {
  const w = await protectAssetEditRequests(page);
  const data = await customers(page);
  await validateCustomers(page, data);
  expect(w).toHaveLength(0);
});

/**
 * Test ID: RR-13
 * Role: Admin
 * Module: Rental Rates
 * Objective: Verify RR-13 - Customer selector inspection and cancel using the explicit actions and assertions in this test.
 * Steps: Follow the RR-13 - Customer selector inspection and cancel flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - RR-13 - Customer selector inspection and cancel", async ({
  page,
}) => {
  const w = await protectAssetEditRequests(page);
  await customers(page);
  const button = main(page).getByRole("button", {
    name: "Search customers…",
    exact: true,
  });
  await button.click();
  const input = page
    .getByRole("textbox")
    .or(page.getByRole("searchbox"))
    .filter({ visible: true });
  await expect(input.first()).toBeVisible();
  console.log("CUSTOMER SELECTOR:", await page.locator("body").ariaSnapshot());
  await page.keyboard.press("Escape");
  expect(w).toHaveLength(0);
});

/**
 * Test ID: RR-14
 * Role: Admin
 * Module: Rental Rates
 * Objective: Verify RR-14 - Existing customer override details using the explicit actions and assertions in this test.
 * Steps: Follow the RR-14 - Existing customer override details flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - RR-14 - Existing customer override details", async ({ page }) => {
  const w = await protectAssetEditRequests(page);
  const data = await customers(page);
  const c = data.items[0];
  if (!c) throw new Error("No customer override fixture available");
  const responses: unknown[] = [];
  const pending: Promise<void>[] = [];
  const listener = (r: Response) => {
    if (
      new URL(r.url()).pathname.startsWith("/api/proxy/") &&
      r.request().method() === "GET"
    )
      pending.push(
        (async () => {
          let body: unknown;
          try {
            body = await r.json();
          } catch {
            body = "Non-JSON";
          }
          responses.push({
            endpoint: new URL(r.url()).pathname,
            status: r.status(),
            body,
          });
        })(),
      );
  };
  page.on("response", listener);
  try {
    const row = main(page)
      .getByRole("row")
      .filter({
        has: page.getByRole("cell", {
          name: c.customer.displayName,
          exact: true,
        }),
      });
    await expect(row).toHaveCount(1);
    await row.click();
    await expect
      .poll(async () => await page.locator("body").ariaSnapshot())
      .toContain(c.customer.displayName);
    await expect
      .poll(async () => await page.locator("body").ariaSnapshot(), {
        timeout: 10000,
      })
      .toMatch(
        /(?:Rate Per Day|Current Rate|Default Rate|Override Rate|Asset Type)/i,
      );
    console.log(
      "CUSTOMER OVERRIDE DETAILS:",
      await page.locator("body").ariaSnapshot(),
    );
  } finally {
    page.off("response", listener);
    await Promise.allSettled(pending);
    console.log("CUSTOMER DETAIL API:", JSON.stringify(responses, null, 2));
  }
  expect(w).toHaveLength(0);
});
