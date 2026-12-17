import { test, expect } from "@playwright/test";
import { protectAssetListRequests, openAssetList, applyAssetFilters, validateFilteredAssets, validateAssetListUI, type AssetFilters } from "../../helpers/asset-list-filter.helper";

test.use({ serviceWorkers: "block" });

// ==========================================
// AL-FL-23: Pallet-specific API/UI properties
// ==========================================

/**
 * Test ID: AL-FL-23
 * Role: Admin
 * Module: Assets
 * Objective: Verify pallet classification consistency.
 * Steps: Filter the asset kind and verify classification properties in both API records and table rows.
 * Expected Result: Assertions confirm the stated behavior without persisting an application mutation.
 * Data Safety: Read-only list and filter requests; no application writes.
 * Known Defect: None identified.
 */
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

/**
 * Test ID: AL-FL-24
 * Role: Admin
 * Module: Assets
 * Objective: Verify cylinder classification consistency.
 * Steps: Filter the asset kind and verify classification properties in both API records and table rows.
 * Expected Result: Assertions confirm the stated behavior without persisting an application mutation.
 * Data Safety: Read-only list and filter requests; no application writes.
 * Known Defect: None identified.
 */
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
