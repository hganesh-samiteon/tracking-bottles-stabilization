import { test, expect } from "@playwright/test";
import { protectAssetListRequests, openAssetList, applyAssetFilters, validateFilteredAssets, validateAssetListUI, type AssetFilters } from "../../helpers/asset-list-filter.helper";

test.use({ serviceWorkers: "block" });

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
  /**
   * Test ID: AL-FL-01, AL-FL-02, AL-FL-03, AL-FL-04, AL-FL-05, AL-FL-06, AL-FL-07, AL-FL-08, AL-FL-10, AL-FL-11, AL-FL-13, AL-FL-14, AL-FL-16, AL-FL-17, AL-FL-18, AL-FL-19
   * Role: Admin
   * Module: Assets
   * Objective: Apply the scenario filters and verify API parameters, returned assets, and rendered table values.
   * Steps: Apply the scenario filters and verify API parameters, returned assets, and rendered table values.
   * Expected Result: Assertions confirm the stated behavior without persisting an application mutation.
   * Data Safety: Read-only list and filter requests; no application writes.
   * Known Defect: None identified.
   */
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
