import { test, expect} from "@playwright/test";
import { main, rateRows, rates, customers, rateRow, existing, validateRates, form, cancel } from "../../helpers/rental-rates.helper";
import { protectAssetEditRequests } from "../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });
test.describe.configure({ timeout: 90000 });

/**
 * Test ID: RR-01
 * Role: Admin
 * Module: Rental Rates
 * Objective: Verify RR-01 - Rental Rates navigation using the explicit actions and assertions in this test.
 * Steps: Follow the RR-01 - Rental Rates navigation flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - RR-01 - Rental Rates navigation", async ({ page }) => {
  const w = await protectAssetEditRequests(page);
  await rates(page);
  await customers(page);
  expect(w).toHaveLength(0);
});

/**
 * Test ID: RR-02
 * Role: Admin
 * Module: Rental Rates
 * Objective: Verify RR-02 - Asset Type rate API and table using the explicit actions and assertions in this test.
 * Steps: Follow the RR-02 - Asset Type rate API and table flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - RR-02 - Asset Type rate API and table", async ({ page }) => {
  const w = await protectAssetEditRequests(page);
  const { data } = await rates(page);
  await validateRates(page, data);
  expect(w).toHaveLength(0);
});

/**
 * Test ID: RR-03
 * Role: Admin
 * Module: Rental Rates
 * Objective: Verify RR-03 - Rate name and code search using the explicit actions and assertions in this test.
 * Steps: Follow the RR-03 - Rate name and code search flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - RR-03 - Rate name and code search", async ({ page }) => {
  const w = await protectAssetEditRequests(page);
  const { data, types } = await rates(page);
  const r =
    data.find((x) => x.assetType.name !== x.assetType.code) ?? existing(data);
  const search = main(page).getByRole("searchbox");
  for (const term of [r.assetType.name, r.assetType.code]) {
    await search.fill(term);
    const expected = types.filter((t) =>
      [t.name, t.code].some((v) =>
        v.toLowerCase().includes(term.toLowerCase()),
      ),
    );
    await expect(rateRows(page)).toHaveCount(expected.length);
    await expect(rateRow(page, r)).toBeVisible();
  }
  expect(w).toHaveLength(0);
});

/**
 * Test ID: RR-04
 * Role: Admin
 * Module: Rental Rates
 * Objective: Verify RR-04 - Invalid search and reset using the explicit actions and assertions in this test.
 * Steps: Follow the RR-04 - Invalid search and reset flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - RR-04 - Invalid search and reset", async ({ page }) => {
  const w = await protectAssetEditRequests(page);
  const { types } = await rates(page);
  const s = main(page).getByRole("searchbox");
  await s.fill(`NO-RATE-${Date.now()}`);
  await expect(rateRows(page)).toHaveCount(0);
  await s.fill("");
  await expect(rateRows(page)).toHaveCount(types.length);
  expect(w).toHaveLength(0);
});

/**
 * Test ID: RR-05
 * Role: Admin
 * Module: Rental Rates
 * Objective: Verify RR-05 - Add rate eligibility and disabled state using the explicit actions and assertions in this test.
 * Steps: Follow the RR-05 - Add rate eligibility and disabled state flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - RR-05 - Add rate eligibility and disabled state", async ({
  page,
}) => {
  const w = await protectAssetEditRequests(page);
  const { data, types } = await rates(page);
  const eligible = types.filter(
    (t) => t.active && !data.some((r) => r.assetTypeId === t.id),
  );
  await main(page)
    .getByRole("button", { name: "Add Rental Rate", exact: true })
    .click();
  const f = await form(page);
  const combo = f.dialog.getByRole("combobox");
  if (eligible.length === 0) {
    await expect(f.dialog).toContainText("No new Asset types");
    await expect(combo).toBeDisabled();
    await expect(f.rate).toBeDisabled();
    await expect(f.date).toBeDisabled();
    await expect(f.save).toBeDisabled();
  } else {
    await expect(combo).toBeEnabled();
    await combo.click();
    for (const t of eligible)
      await expect(
        page.getByRole("option", { name: t.name, exact: true }),
      ).toBeVisible();
    await page.keyboard.press("Escape");
  }
  await cancel(f);
  expect(w).toHaveLength(0);
});
