import { test, expect } from "@playwright/test";
import { protectAssetListRequests } from "../../helpers/asset-list-filter.helper";
import { FULL_HEADERS, prepareAssetExport, downloadAssetExport, validateExportedAssets } from "../../helpers/asset-export.helper";

test.use({ serviceWorkers: "block", acceptDownloads: true });
test.describe.configure({ timeout: 90000 });

// ==========================================
// AL-EX-03
// Excel download and format
// ==========================================

/**
 * Test ID: AL-EX-03
 * Role: Admin
 * Module: Assets
 * Objective: verify Excel download and workbook.
 * Steps: Download the workbook, inspect worksheet headers and rows, and compare exported asset fields with API records.
 * Expected Result: Assertions confirm the stated behavior without persisting an application mutation.
 * Data Safety: Read-only export; workbook artifacts are test outputs.
 * Known Defect: None identified.
 */
test("Admin - AL-EX-03 - Verify Excel download and workbook", async ({
  page,
}) => {
  const blockedWrites = await protectAssetListRequests(page);

  const { total } = await prepareAssetExport(page);

  const result = await downloadAssetExport(page, total, "all-assets");

  expect(result.fileName).toMatch(/\.xlsx$/i);

  expect(result.sheet.name).toBe("Assets");

  expect(result.sheet.columnCount).toBe(10);

  expect(result.sheet.rowCount).toBe(total + 1);

  expect(result.sheet.actualRowCount).toBe(total + 1);

  expect(result.rows).toHaveLength(total);

  expect(result.apiAssets).toHaveLength(total);

  expect(blockedWrites).toHaveLength(0);

  console.log("Excel file validation: PASSED");
});

// ==========================================
// AL-EX-04
// Headers and API consistency
// ==========================================

/**
 * Test ID: AL-EX-04
 * Role: Admin
 * Module: Assets
 * Objective: verify export headers and asset data.
 * Steps: Download the workbook, inspect worksheet headers and rows, and compare exported asset fields with API records.
 * Expected Result: Assertions confirm the stated behavior without persisting an application mutation.
 * Data Safety: Read-only export; workbook artifacts are test outputs.
 * Known Defect: None identified.
 */
test("Admin - AL-EX-04 - Verify export headers and asset data", async ({
  page,
}) => {
  const blockedWrites = await protectAssetListRequests(page);

  const { total } = await prepareAssetExport(page);

  const result = await downloadAssetExport(page, total, "asset-data");

  expect(result.headers).toEqual(FULL_HEADERS);

  expect(result.rows).toHaveLength(total);

  expect(result.apiAssets).toHaveLength(total);

  validateExportedAssets(result.rows, result.apiAssets, result.headers);

  expect(blockedWrites).toHaveLength(0);
});
