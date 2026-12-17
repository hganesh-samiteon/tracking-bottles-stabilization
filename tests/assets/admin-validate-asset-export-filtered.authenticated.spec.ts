import { test, expect } from "@playwright/test";
import { protectAssetListRequests } from "../../helpers/asset-list-filter.helper";
import { FULL_HEADERS, PALLET_HEADERS, prepareAssetExport, downloadAssetExport, validateExportedAssets } from "../../helpers/asset-export.helper";

test.use({ serviceWorkers: "block", acceptDownloads: true });
test.describe.configure({ timeout: 90000 });

// ==========================================
// AL-EX-05
// Cylinder and Pallet filtered exports
// ==========================================

/**
 * Test ID: AL-EX-05
 * Role: Admin
 * Module: Assets
 * Objective: verify filtered asset exports.
 * Steps: Apply asset-kind filters, download each workbook, and verify filtered records and pagination completeness.
 * Expected Result: Assertions confirm the stated behavior without persisting an application mutation.
 * Data Safety: Read-only export; workbook artifacts are test outputs.
 * Known Defect: None identified.
 */
test("Admin - AL-EX-05 - Verify filtered asset exports", async ({ page }) => {
  const blockedWrites = await protectAssetListRequests(page);

  for (const kind of ["Cylinders", "Pallets"] as const) {
    const { total } = await prepareAssetExport(page, kind);

    const result = await downloadAssetExport(page, total, kind.toLowerCase());

    const isPallet = kind === "Pallets";

    expect(result.headers).toEqual(isPallet ? PALLET_HEADERS : FULL_HEADERS);

    expect(result.rows).toHaveLength(total);

    expect(result.apiAssets).toHaveLength(total);

    expect(result.apiPages.length).toBeGreaterThan(0);

    for (const apiPage of result.apiPages) {
      expect(apiPage.params.isPallet).toBe(String(isPallet));
    }

    for (const asset of result.apiAssets) {
      expect.soft(asset.isPallet).toBe(isPallet);
    }

    validateExportedAssets(result.rows, result.apiAssets, result.headers);

    console.log(`${kind} filtered export validated`);
  }

  expect(blockedWrites).toHaveLength(0);
});

// ==========================================
// AL-EX-06
// Complete export across pagination
// ==========================================

/**
 * Test ID: AL-EX-06
 * Role: Admin
 * Module: Assets
 * Objective: verify export pagination completeness.
 * Steps: Apply asset-kind filters, download each workbook, and verify filtered records and pagination completeness.
 * Expected Result: Assertions confirm the stated behavior without persisting an application mutation.
 * Data Safety: Read-only export; workbook artifacts are test outputs.
 * Known Defect: None identified.
 */
test("Admin - AL-EX-06 - Verify export pagination completeness", async ({
  page,
}) => {
  const blockedWrites = await protectAssetListRequests(page);

  const { result: initial, total } = await prepareAssetExport(page);

  const visiblePageSize = initial.response.data.pagination.limit;

  expect(total, "Test requires more assets than one UI page").toBeGreaterThan(
    visiblePageSize,
  );

  const result = await downloadAssetExport(page, total, "pagination");

  const exportBatchSize = 200;

  const expectedApiPages = Math.ceil(total / exportBatchSize);

  expect(result.apiPages).toHaveLength(expectedApiPages);

  expect(result.rows).toHaveLength(total);

  expect(result.apiAssets).toHaveLength(total);

  expect(result.rows.length).toBeGreaterThan(visiblePageSize);

  expect(new Set(result.apiAssets.map((asset) => asset.id)).size).toBe(total);

  for (let index = 0; index < result.apiPages.length; index++) {
    const apiPage = result.apiPages[index];

    expect(apiPage.params.page).toBe(String(index + 1));

    expect(apiPage.params.limit).toBe("200");

    expect(apiPage.pagination.total).toBe(total);

    const expectedRecords = Math.min(
      exportBatchSize,
      total - index * exportBatchSize,
    );

    expect(apiPage.assets).toHaveLength(expectedRecords);
  }

  // Ensure first-page and subsequent-page assets
  // are all represented in the workbook.
  validateExportedAssets(result.rows, result.apiAssets, result.headers);

  console.log("\n========== PAGINATION VALIDATION ==========");

  console.log({
    uiPageSize: visiblePageSize,
    totalMatchingAssets: total,
    exportBatchSize,
    expectedApiPages,
    actualApiPages: result.apiPages.length,
    exportedRecords: result.rows.length,
    uniqueAssetIds: new Set(result.apiAssets.map((asset) => asset.id)).size,
  });

  expect(blockedWrites).toHaveLength(0);
});
