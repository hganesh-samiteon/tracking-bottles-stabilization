import { test, expect, type Page, type Response } from "@playwright/test";

import { stat } from "node:fs/promises";
import ExcelJS from "exceljs";

import {
  openAssetList,
  applyAssetFilters,
  protectAssetListRequests,
  type Asset,
} from "../../helpers/asset-list-filter.helper";

test.use({
  serviceWorkers: "block",
  acceptDownloads: true,
});

test.describe.configure({
  timeout: 90000,
});

type ExportKind = "All" | "Cylinders" | "Pallets";

type ExportAsset = Asset & {
  description: string | null;
  ownership: {
    type: string;
    customerId: number | null;
    customerName: string | null;
  };
};

type ExportApiPage = {
  params: Record<string, string>;
  status: number;
  assets: ExportAsset[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

const FULL_HEADERS = [
  "Serial Number",
  "Barcode",
  "Branch",
  "Type",
  "Product Code",
  "Description",
  "Ownership",
  "Filled Status",
  "Asset Status",
  "Asset State",
];

const PALLET_HEADERS = [
  "Serial Number",
  "Barcode",
  "Branch",
  "Type",
  "Description",
  "Ownership",
  "Asset Status",
  "Asset State",
];

// ==========================================
// REUSABLE EXPORT FUNCTIONS
// ==========================================

async function prepareAssetExport(page: Page, kind: ExportKind = "All") {
  const initial = await openAssetList(page);

  const result =
    kind === "All" ? initial : await applyAssetFilters(page, { kind });

  const total = result.response.data.pagination.total;

  expect(total).toBeGreaterThan(0);

  console.log({
    kind,
    expectedTotal: total,
    currentPage: result.response.data.pagination.page,
    pageSize: result.response.data.pagination.limit,
  });

  return {
    result,
    total,
  };
}

async function openExportDialog(page: Page, expectedTotal: number) {
  const exportButton = page.getByRole("main").getByRole("button", {
    name: "Export",
    exact: true,
  });

  await expect(exportButton).toBeVisible();
  await expect(exportButton).toBeEnabled();

  await exportButton.click();

  const dialog = page.getByRole("dialog", {
    name: "Export data",
    exact: true,
  });

  await expect(dialog).toBeVisible();

  await expect(
    dialog.getByRole("heading", {
      name: "Export data",
      exact: true,
    }),
  ).toBeVisible();

  await expect(dialog).toContainText(`export ${expectedTotal} assets`);

  await expect(dialog).toContainText(
    "The file will include all records matching the current filters.",
  );

  return {
    dialog,

    confirmButton: dialog.getByRole("button", {
      name: "Export",
      exact: true,
    }),

    cancelButton: dialog.getByRole("button", {
      name: "Cancel",
      exact: true,
    }),

    closeButton: dialog.getByRole("button", {
      name: "Close",
      exact: true,
    }),
  };
}

async function downloadAssetExport(
  page: Page,
  expectedTotal: number,
  label: string,
) {
  const form = await openExportDialog(page, expectedTotal);

  const apiPages: ExportApiPage[] = [];
  const pendingResponses: Promise<void>[] = [];

  const onResponse = (response: Response) => {
    const url = new URL(response.url());

    if (
      url.origin !== new URL(page.url()).origin ||
      url.pathname !== "/api/proxy/assets" ||
      response.request().method() !== "GET"
    ) {
      return;
    }

    const task = (async () => {
      expect(response.status()).toBe(200);

      const body = await response.json();

      expect(body.success).toBe(true);

      expect(Array.isArray(body.data.assets)).toBe(true);

      apiPages.push({
        params: Object.fromEntries(url.searchParams),
        status: response.status(),
        assets: body.data.assets as ExportAsset[],
        pagination: body.data.pagination,
      });
    })();

    // Register a rejection handler immediately.
    void task.catch(() => {});

    pendingResponses.push(task);
  };

  page.on("response", onResponse);

  try {
    await expect(form.confirmButton).toBeEnabled();

    const [download] = await Promise.all([
      page.waitForEvent("download", {
        timeout: 30000,
      }),

      form.confirmButton.click(),
    ]);

    await Promise.all(pendingResponses);

    expect(await download.failure()).toBeNull();

    const fileName = download.suggestedFilename();

    expect(fileName).toMatch(
      /^Asset_List_Export_[A-Z]{3}_\d{1,2}_\d{4}\.xlsx$/i,
    );

    const filePath = test.info().outputPath(`${label}-${fileName}`);

    await download.saveAs(filePath);

    const fileStats = await stat(filePath);

    expect(fileStats.size).toBeGreaterThan(0);

    const workbook = new ExcelJS.Workbook();

    await workbook.xlsx.readFile(filePath);

    const sheet = workbook.getWorksheet("Assets");

    expect(sheet).toBeDefined();

    if (!sheet) {
      throw new Error("Assets worksheet not found");
    }

    const headers = Array.from({ length: sheet.columnCount }, (_, index) =>
      sheet
        .getRow(1)
        .getCell(index + 1)
        .text.trim(),
    );

    const rows: Record<string, string>[] = [];

    for (let rowIndex = 2; rowIndex <= sheet.rowCount; rowIndex++) {
      const row = sheet.getRow(rowIndex);

      const record: Record<string, string> = {};

      headers.forEach((header, index) => {
        record[header] = row.getCell(index + 1).text.trim();
      });

      rows.push(record);
    }

    apiPages.sort((a, b) => a.pagination.page - b.pagination.page);

    const apiAssets = apiPages.flatMap((entry) => entry.assets);

    console.log("\n========== EXPORT SUMMARY ==========");

    console.log({
      label,
      fileName,
      sizeInBytes: fileStats.size,
      worksheet: sheet.name,
      expectedTotal,
      workbookRows: sheet.rowCount,
      exportedRecords: rows.length,
      columnCount: sheet.columnCount,
      apiRecords: apiAssets.length,
      headers,
    });

    console.log("\n========== EXPORT API PAGES ==========");

    console.table(
      apiPages.map((entry) => ({
        page: entry.pagination.page,
        limit: entry.pagination.limit,
        total: entry.pagination.total,
        returnedRecords: entry.assets.length,
        params: JSON.stringify(entry.params),
      })),
    );

    await test.info().attach(`${label}-workbook`, {
      path: filePath,
    });

    await test.info().attach(`${label}-summary`, {
      body: JSON.stringify(
        {
          fileName,
          expectedTotal,
          headers,
          exportedRecords: rows.length,
          apiPages: apiPages.map((entry) => ({
            params: entry.params,
            pagination: entry.pagination,
            returnedRecords: entry.assets.length,
          })),
        },
        null,
        2,
      ),
      contentType: "application/json",
    });

    await expect(form.dialog).toBeHidden();

    return {
      fileName,
      filePath,
      headers,
      rows,
      apiAssets,
      apiPages,
      sheet,
    };
  } finally {
    page.off("response", onResponse);
  }
}

function normalize(value: unknown): string {
  return String(value ?? "")
    .trim()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function validateExportedAssets(
  rows: Record<string, string>[],
  assets: ExportAsset[],
  headers: string[],
) {
  expect(rows.length).toBe(assets.length);

  const key = (serial: string, barcode: string) =>
    JSON.stringify([serial, barcode]);

  const assetMap = new Map(
    assets.map((asset) => [key(asset.serialNumber, asset.barcode), asset]),
  );

  expect(assetMap.size).toBe(assets.length);

  const exportedKeys = rows.map((row) =>
    key(row["Serial Number"], row["Barcode"]),
  );

  // Verify no duplicated or missing asset identifiers.
  expect(new Set(exportedKeys).size).toBe(rows.length);

  expect([...exportedKeys].sort()).toEqual([...assetMap.keys()].sort());

  for (const row of rows) {
    const asset = assetMap.get(key(row["Serial Number"], row["Barcode"]));

    expect(asset).toBeDefined();

    if (!asset) {
      throw new Error(`Unknown exported asset: ${row["Serial Number"]}`);
    }

    const expected: Record<string, unknown> = {
      "Serial Number": asset.serialNumber,
      Barcode: asset.barcode,
      Branch: asset.branch?.name ?? "",
      Type: asset.type.name,
      "Product Code": asset.productCode ?? "",
      Description: asset.description ?? "",
      Ownership: asset.ownership?.type ?? "",
      "Filled Status": asset.fillStatus ?? "",
      "Asset Status": asset.status,
      "Asset State": asset.isActive ? "Active" : "Inactive",
    };

    for (const header of headers) {
      const actual = row[header];

      // Null values may be displayed as blank,
      // N/A or a placeholder dash.
      if (
        expected[header] === "" &&
        ["", "-", "—", "N/A", "Not applicable"].includes(actual)
      ) {
        continue;
      }

      const statusColumn = [
        "Asset Status",
        "Filled Status",
        "Asset State",
        "Ownership",
      ].includes(header);

      if (statusColumn) {
        expect
          .soft(normalize(actual), `${asset.serialNumber}: ${header}`)
          .toBe(normalize(expected[header]));
      } else {
        expect
          .soft(actual, `${asset.serialNumber}: ${header}`)
          .toBe(String(expected[header] ?? "").trim());
      }
    }
  }

  console.log(`Compared ${rows.length} exported records with API data.`);
}

// ==========================================
// AL-EX-01
// Confirmation and total asset count
// ==========================================

test("Admin - AL-EX-01 - Verify export confirmation and count", async ({
  page,
}) => {
  const blockedWrites = await protectAssetListRequests(page);

  for (const kind of ["All", "Pallets"] as const) {
    const { total } = await prepareAssetExport(page, kind);

    const form = await openExportDialog(page, total);

    await expect(form.confirmButton).toBeEnabled();
    await expect(form.cancelButton).toBeEnabled();
    await expect(form.closeButton).toBeEnabled();

    console.log(await form.dialog.ariaSnapshot());

    await form.cancelButton.click();

    await expect(form.dialog).toBeHidden();
  }

  expect(blockedWrites).toHaveLength(0);
});

// ==========================================
// AL-EX-02
// Cancel and Close without downloading
// ==========================================

test("Admin - AL-EX-02 - Cancel and Close export confirmation", async ({
  page,
}) => {
  const blockedWrites = await protectAssetListRequests(page);

  const { total } = await prepareAssetExport(page);

  const downloads: string[] = [];
  const exportRequests: string[] = [];

  page.on("download", (download) => {
    downloads.push(download.suggestedFilename());
  });

  page.on("request", (request) => {
    const url = new URL(request.url());

    if (
      url.pathname === "/api/proxy/assets" &&
      url.searchParams.get("limit") === "200"
    ) {
      exportRequests.push(request.url());
    }
  });

  for (const action of ["Cancel", "Close"] as const) {
    const form = await openExportDialog(page, total);

    if (action === "Cancel") {
      await form.cancelButton.click();
    } else {
      await form.closeButton.click();
    }

    await expect(form.dialog).toBeHidden();

    await expect(page.getByRole("main").getByRole("table")).toBeVisible();

    // Observe whether cancellation incorrectly
    // triggers a download.
    await page.waitForTimeout(1000);

    expect(downloads).toHaveLength(0);
    expect(exportRequests).toHaveLength(0);

    console.log(`${action}: no export triggered`);
  }

  expect(blockedWrites).toHaveLength(0);
});

// ==========================================
// AL-EX-03
// Excel download and format
// ==========================================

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

// ==========================================
// AL-EX-05
// Cylinder and Pallet filtered exports
// ==========================================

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
