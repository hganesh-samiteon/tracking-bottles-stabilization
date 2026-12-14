import { test, expect } from "@playwright/test";

import {
  protectAssetListRequests,
  openAssetList,
  openAssetFilters,
  setAssetFilters,
  applyAssetFilters,
  captureAssetListResponse,
  validateFilteredAssets,
  validateAssetListUI,
  dropdownText,
  type AssetFilters,
} from "../../helpers/asset-list-filter.helper";

test.use({
  serviceWorkers: "block",
});

type Scenario = {
  id: string;
  name: string;
  filters: AssetFilters;
  requireRecords?: boolean;
};

const scenarios: Scenario[] = [
  // Branch filters
  {
    id: "AL-FL-01",
    name: "Filter Midland assets",
    filters: { branch: "Midland" },
    requireRecords: true,
  },
  {
    id: "AL-FL-02",
    name: "Filter Corpus Christi assets",
    filters: { branch: "Corpus Christi" },
    requireRecords: true,
  },
  {
    id: "AL-FL-03",
    name: "Filter Louisiana assets",
    filters: { branch: "Louisiana" },
    requireRecords: true,
  },

  // Asset Type filters
  {
    id: "AL-FL-04",
    name: "Filter AC-145 assets",
    filters: { assetType: "AC-145" },
    requireRecords: true,
  },
  {
    id: "AL-FL-05",
    name: "Filter ARG-180L assets",
    filters: { assetType: "ARG-180L" },
    requireRecords: true,
  },
  {
    id: "AL-FL-06",
    name: "Filter CYL-PAL RENTAL assets",
    filters: { assetType: "CYL-PAL RENTAL" },
    requireRecords: true,
  },

  // Pallets / Cylinders
  {
    id: "AL-FL-07",
    name: "Filter Pallets only",
    filters: { kind: "Pallets" },
    requireRecords: true,
  },
  {
    id: "AL-FL-08",
    name: "Filter Cylinders only",
    filters: { kind: "Cylinders" },
    requireRecords: true,
  },

  // Filled Status
  {
    id: "AL-FL-10",
    name: "Filter Full assets",
    filters: { fillStatus: "Full" },
  },
  {
    id: "AL-FL-11",
    name: "Filter Empty assets",
    filters: { fillStatus: "Empty" },
    requireRecords: true,
  },

  // Asset State
  {
    id: "AL-FL-13",
    name: "Filter Active assets",
    filters: { assetState: "Active" },
    requireRecords: true,
  },
  {
    id: "AL-FL-14",
    name: "Filter Inactive assets",
    filters: { assetState: "Inactive" },
  },

  // Combined filters
  {
    id: "AL-FL-16",
    name: "Filter Midland Cylinders",
    filters: {
      branch: "Midland",
      kind: "Cylinders",
    },
    requireRecords: true,
  },
  {
    id: "AL-FL-17",
    name: "Filter Active Pallets",
    filters: {
      kind: "Pallets",
      assetState: "Active",
    },
    requireRecords: true,
  },
  {
    id: "AL-FL-18",
    name: "Filter Empty AC-145 Cylinders",
    filters: {
      assetType: "AC-145",
      fillStatus: "Empty",
      kind: "Cylinders",
    },
    requireRecords: true,
  },
  {
    id: "AL-FL-19",
    name: "Filter Midland Active Empty Cylinders",
    filters: {
      branch: "Midland",
      kind: "Cylinders",
      fillStatus: "Empty",
      assetState: "Active",
    },
    requireRecords: true,
  },
];

// 16 parameterized filter tests
for (const scenario of scenarios) {
  test(`Admin - ${scenario.id} - ${scenario.name}`, async ({ page }) => {
    test.setTimeout(60000);

    const blockedWrites = await protectAssetListRequests(page);

    console.log(`\n========== ${scenario.id} ==========`);

    const baseline = await openAssetList(page);

    const result = await applyAssetFilters(page, scenario.filters);

    expect(result.params).not.toEqual(baseline.params);

    expect(result.response.data.pagination.page).toBe(1);

    if (scenario.requireRecords) {
      expect(result.response.data.pagination.total).toBeGreaterThan(0);
    }

    validateFilteredAssets(result, scenario.filters);

    await validateAssetListUI(page, result);

    expect(blockedWrites).toHaveLength(0);

    await test.info().attach(`${scenario.id}-result`, {
      body: JSON.stringify(
        {
          scenario,
          queryParameters: result.params,
          result: result.response,
          blockedWrites,
        },
        null,
        2,
      ),
      contentType: "application/json",
    });

    console.log(`${scenario.id}: COMPLETED`);
  });
}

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

// ==========================================
// AL-FL-23: Pallet-specific API/UI properties
// ==========================================

test("Admin - AL-FL-23 - Pallet classification consistency", async ({
  page,
}) => {
  test.setTimeout(60000);

  const blockedWrites = await protectAssetListRequests(page);

  await openAssetList(page);

  const filters: AssetFilters = {
    kind: "Pallets",
    assetType: "CYL-PAL RENTAL",
  };

  const result = await applyAssetFilters(page, filters);

  const assets = result.response.data.assets;

  expect(assets.length).toBeGreaterThan(0);

  validateFilteredAssets(result, filters);

  for (const asset of assets) {
    expect(asset.isPallet).toBe(true);
    expect(asset.type.isPallet).toBe(true);
    expect(asset.fillStatus).toBeNull();
    expect(asset.productCode).toBeNull();
  }

  await validateAssetListUI(page, result);

  expect(blockedWrites).toHaveLength(0);

  console.log("AL-FL-23: COMPLETED");
});

// ==========================================
// AL-FL-24: Cylinder-specific API/UI properties
// ==========================================

test("Admin - AL-FL-24 - Cylinder classification consistency", async ({
  page,
}) => {
  test.setTimeout(60000);

  const blockedWrites = await protectAssetListRequests(page);

  await openAssetList(page);

  const filters: AssetFilters = {
    kind: "Cylinders",
    assetType: "AC-145",
    assetState: "Active",
  };

  const result = await applyAssetFilters(page, filters);

  const assets = result.response.data.assets;

  expect(assets.length).toBeGreaterThan(0);

  validateFilteredAssets(result, filters);

  for (const asset of assets) {
    expect(asset.isPallet).toBe(false);
    expect(asset.type.isPallet).toBe(false);
    expect(asset.isActive).toBe(true);
  }

  await validateAssetListUI(page, result);

  expect(blockedWrites).toHaveLength(0);

  console.log("AL-FL-24: COMPLETED");
});
