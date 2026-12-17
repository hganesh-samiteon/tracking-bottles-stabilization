import { test, expect } from "@playwright/test";
import { protectAssetListRequests, openAssetList, openAssetFilters, setAssetFilters, applyAssetFilters, captureAssetListResponse, validateFilteredAssets, validateAssetListUI, dropdownText, type AssetFilters } from "../../helpers/asset-list-filter.helper";

test.use({ serviceWorkers: "block" });

// ==========================================
// Reset individual filters: 3 tests
// ==========================================

const resetScenarios: {
  id: string;
  name: string;
  initial: AssetFilters;
  reset: AssetFilters;
}[] = [
  {
    id: "AL-FL-09",
    name: "Restore all Pallets and Cylinders",
    initial: { kind: "Pallets" },
    reset: { kind: "All" },
  },
  {
    id: "AL-FL-12",
    name: "Restore all Filled Statuses",
    initial: { fillStatus: "Empty" },
    reset: { fillStatus: "All Filled Statuses" },
  },
  {
    id: "AL-FL-15",
    name: "Restore all Asset States",
    initial: { assetState: "Active" },
    reset: { assetState: "All" },
  },
];

for (const scenario of resetScenarios) {
  /**
   * Test ID: AL-FL-09, AL-FL-12, AL-FL-15
   * Role: Admin
   * Module: Assets
   * Objective: Reset or cancel filters and verify the query, displayed results, and pagination state.
   * Steps: Reset or cancel filters and verify the query, displayed results, and pagination state.
   * Expected Result: Assertions confirm the stated behavior without persisting an application mutation.
   * Data Safety: Read-only list and filter requests; no application writes.
   * Known Defect: None identified.
   */
  test(`Admin - ${scenario.id} - ${scenario.name}`, async ({ page }) => {
    test.setTimeout(60000);

    const blockedWrites = await protectAssetListRequests(page);

    const baseline = await openAssetList(page);

    const filtered = await applyAssetFilters(page, scenario.initial);

    validateFilteredAssets(filtered, scenario.initial);

    await validateAssetListUI(page, filtered);

    const reset = await applyAssetFilters(page, scenario.reset);

    expect(reset.params).toEqual(baseline.params);

    expect(reset.response.data.pagination.total).toBe(
      baseline.response.data.pagination.total,
    );

    await validateAssetListUI(page, reset);

    expect(blockedWrites).toHaveLength(0);

    console.log(`${scenario.id}: COMPLETED`);
  });
}

// ==========================================
// AL-FL-20: Clear All filters
// ==========================================

/**
 * Test ID: AL-FL-20
 * Role: Admin
 * Module: Assets
 * Objective: clear all applied filters.
 * Steps: Reset or cancel filters and verify the query, displayed results, and pagination state.
 * Expected Result: Assertions confirm the stated behavior without persisting an application mutation.
 * Data Safety: Read-only list and filter requests; no application writes.
 * Known Defect: None identified.
 */
test("Admin - AL-FL-20 - Clear all applied filters", async ({ page }) => {
  test.setTimeout(60000);

  const blockedWrites = await protectAssetListRequests(page);

  const baseline = await openAssetList(page);

  const filters: AssetFilters = {
    assetType: "AC-145",
    kind: "Cylinders",
    fillStatus: "Empty",
    assetState: "Active",
  };

  const filtered = await applyAssetFilters(page, filters);

  validateFilteredAssets(filtered, filters);

  await validateAssetListUI(page, filtered);

  const dialog = await openAssetFilters(page);

  const clearButton = dialog.getByRole("button", {
    name: "Clear All",
    exact: true,
  });

  await expect(clearButton).toBeEnabled();

  await clearButton.click();

  const dropdowns = dialog.getByRole("combobox");

  await expect(dropdowns.nth(0)).toHaveText(dropdownText("All Statuses"));

  await expect(dropdowns.nth(1)).toHaveText(dropdownText("All Types"));

  await expect(dropdowns.nth(2)).toHaveText(dropdownText("All"));

  await expect(dropdowns.nth(3)).toHaveText(
    dropdownText("All Filled Statuses"),
  );

  await expect(dropdowns.nth(4)).toHaveText(dropdownText("All"));

  const reset = await captureAssetListResponse(page, async () => {
    await dialog
      .getByRole("button", {
        name: "Apply Filters",
        exact: true,
      })
      .click();
  });

  await expect(dialog).toBeHidden();

  expect(reset.params).toEqual(baseline.params);

  expect(reset.response.data.pagination.total).toBe(
    baseline.response.data.pagination.total,
  );

  await validateAssetListUI(page, reset);

  expect(blockedWrites).toHaveLength(0);

  console.log("AL-FL-20: COMPLETED");
});

// ==========================================
// AL-FL-21: Cancel uncommitted filters
// ==========================================

/**
 * Test ID: AL-FL-21
 * Role: Admin
 * Module: Assets
 * Objective: cancel filter changes.
 * Steps: Reset or cancel filters and verify the query, displayed results, and pagination state.
 * Expected Result: Assertions confirm the stated behavior without persisting an application mutation.
 * Data Safety: Read-only list and filter requests; no application writes.
 * Known Defect: None identified.
 */
test("Admin - AL-FL-21 - Cancel filter changes", async ({ page }) => {
  test.setTimeout(60000);

  const blockedWrites = await protectAssetListRequests(page);

  await openAssetList(page);

  const applied = await applyAssetFilters(page, { kind: "Pallets" });

  await validateAssetListUI(page, applied);

  let unexpectedAssetRequests = 0;

  page.on("request", (request) => {
    if (
      request.method() === "GET" &&
      new URL(request.url()).pathname === "/api/proxy/assets"
    ) {
      unexpectedAssetRequests++;
    }
  });

  await setAssetFilters(page, {
    kind: "Cylinders",
    assetState: "Inactive",
  });

  const dialog = await openAssetFilters(page);

  await dialog
    .getByRole("button", {
      name: "Cancel",
      exact: true,
    })
    .click();

  await expect(dialog).toBeHidden();

  await validateAssetListUI(page, applied);

  const reopened = await openAssetFilters(page);

  await expect(reopened.getByRole("combobox").nth(2)).toHaveText(
    dropdownText("Pallets"),
  );

  await expect(reopened.getByRole("combobox").nth(4)).toHaveText(
    dropdownText("All"),
  );

  await reopened
    .getByRole("button", {
      name: "Cancel",
      exact: true,
    })
    .click();

  expect(unexpectedAssetRequests).toBe(0);

  expect(blockedWrites).toHaveLength(0);

  console.log("AL-FL-21: COMPLETED");
});

// ==========================================
// AL-FL-22: Filter resets pagination
// ==========================================

/**
 * Test ID: AL-FL-22
 * Role: Admin
 * Module: Assets
 * Objective: applying filter resets pagination.
 * Steps: Reset or cancel filters and verify the query, displayed results, and pagination state.
 * Expected Result: Assertions confirm the stated behavior without persisting an application mutation.
 * Data Safety: Read-only list and filter requests; no application writes.
 * Known Defect: None identified.
 */
test("Admin - AL-FL-22 - Applying filter resets pagination", async ({
  page,
}) => {
  test.setTimeout(60000);

  const blockedWrites = await protectAssetListRequests(page);

  const baseline = await openAssetList(page);

  expect(baseline.response.data.pagination.totalPages).toBeGreaterThan(1);

  const secondPage = await captureAssetListResponse(page, async () => {
    await page
      .getByRole("main")
      .getByRole("button", {
        name: "2",
        exact: true,
      })
      .click();
  });

  expect(secondPage.response.data.pagination.page).toBe(2);

  await validateAssetListUI(page, secondPage);

  const result = await applyAssetFilters(page, { kind: "Pallets" });

  expect(result.params.page).toBe("1");

  expect(result.response.data.pagination.page).toBe(1);

  validateFilteredAssets(result, {
    kind: "Pallets",
  });

  await validateAssetListUI(page, result);

  expect(blockedWrites).toHaveLength(0);

  console.log("AL-FL-22: COMPLETED");
});
