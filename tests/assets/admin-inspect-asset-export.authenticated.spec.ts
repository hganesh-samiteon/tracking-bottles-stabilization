import { test, expect } from "@playwright/test";
import { readFile, stat } from "node:fs/promises";
import ExcelJS from "exceljs";

import {
  openAssetList,
  applyAssetFilters,
} from "../../helpers/asset-list-filter.helper";

import { protectAssetEditRequests } from "../../helpers/asset-edit.helper";

test.use({
  serviceWorkers: "block",
  acceptDownloads: true,
});

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Assets
 * Objective: Verify Inspect Asset List Export functionality using the explicit actions and assertions in this test.
 * Steps: Follow the Inspect Asset List Export functionality flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - Inspect Asset List Export functionality", async ({ page }) => {
  test.setTimeout(120000);

  const writes = await protectAssetEditRequests(page);

  const requests: unknown[] = [];
  const responses: unknown[] = [];

  page.on("request", (request) => {
    const url = new URL(request.url());

    if (url.pathname.startsWith("/api/")) {
      requests.push({
        method: request.method(),
        endpoint: url.pathname + url.search,
        payload: request.postData(),
      });
    }
  });

  page.on("response", (response) => {
    const url = new URL(response.url());

    if (url.pathname.startsWith("/api/")) {
      responses.push({
        endpoint: url.pathname + url.search,
        status: response.status(),
        contentType: response.headers()["content-type"],
        contentDisposition: response.headers()["content-disposition"],
      });
    }
  });

  for (const kind of ["All", "Pallets"] as const) {
    console.log(`\n========== EXPORT ${kind.toUpperCase()} ==========`);

    const initial = await openAssetList(page);

    const result =
      kind === "All" ? initial : await applyAssetFilters(page, { kind });

    const expectedTotal = result.response.data.pagination.total;

    console.log("Expected export count:", expectedTotal);

    console.log(
      "API sample asset:",
      JSON.stringify(result.response.data.assets[0], null, 2),
    );

    const exportButton = page.getByRole("main").getByRole("button", {
      name: "Export",
      exact: true,
    });

    await expect(exportButton).toBeEnabled();

    await exportButton.click();

    const dialog = page.getByRole("dialog", {
      name: "Export data",
      exact: true,
    });

    await expect(dialog).toBeVisible();

    console.log("\n========== EXPORT CONFIRMATION ==========");

    console.log(await dialog.ariaSnapshot());

    await expect(dialog).toContainText(`export ${expectedTotal} assets`);

    const confirmButton = dialog.getByRole("button", {
      name: "Export",
      exact: true,
    });

    await expect(confirmButton).toBeEnabled();

    const requestStart = requests.length;
    const responseStart = responses.length;
    const writeStart = writes.length;

    const downloadPromise = page
      .waitForEvent("download", {
        timeout: 20000,
      })
      .catch(() => null);

    await confirmButton.click();

    const download = await downloadPromise;

    console.log("\n========== EXPORT API REQUESTS ==========");

    console.log(JSON.stringify(requests.slice(requestStart), null, 2));

    console.log("\n========== EXPORT API RESPONSES ==========");

    console.log(JSON.stringify(responses.slice(responseStart), null, 2));

    console.log("\n========== BLOCKED WRITES ==========");

    console.log(JSON.stringify(writes.slice(writeStart), null, 2));

    if (!download) {
      console.log("No download detected after confirmation.");

      console.log(await page.locator("body").ariaSnapshot());

      throw new Error(
        "Export did not produce a download. Inspect the captured requests.",
      );
    }

    const fileName = download.suggestedFilename();

    const filePath = test
      .info()
      .outputPath(`${kind.toLowerCase()}-${fileName}`);

    await download.saveAs(filePath);

    expect(await download.failure()).toBeNull();

    const fileStats = await stat(filePath);

    console.log("\n========== DOWNLOADED FILE ==========");

    console.log({
      kind,
      fileName,
      filePath,
      sizeInBytes: fileStats.size,
      expectedTotal,
    });

    expect(fileStats.size).toBeGreaterThan(0);

    await test.info().attach(`${kind}-export`, {
      path: filePath,
    });

    // Inspect Excel exports.
    if (fileName.toLowerCase().endsWith(".xlsx")) {
      const workbook = new ExcelJS.Workbook();

      await workbook.xlsx.readFile(filePath);

      console.log("\n========== EXCEL WORKBOOK ==========");

      for (const sheet of workbook.worksheets) {
        console.log({
          sheetName: sheet.name,
          rowCount: sheet.rowCount,
          actualRowCount: sheet.actualRowCount,
          columnCount: sheet.columnCount,
        });

        console.log("\n========== FIRST FIVE ROWS ==========");

        for (let index = 1; index <= Math.min(5, sheet.rowCount); index++) {
          console.log(
            JSON.stringify({
              row: index,
              values: sheet.getRow(index).values,
            }),
          );
        }

        console.log("\n========== LAST ROW ==========");

        console.log(JSON.stringify(sheet.getRow(sheet.rowCount).values));
      }
    }

    // Inspect CSV exports.
    else if (fileName.toLowerCase().endsWith(".csv")) {
      const workbook = new ExcelJS.Workbook();

      const sheet = await workbook.csv.readFile(filePath);

      console.log("\n========== CSV STRUCTURE ==========");

      console.log({
        rowCount: sheet.rowCount,
        columnCount: sheet.columnCount,
      });

      for (let index = 1; index <= Math.min(5, sheet.rowCount); index++) {
        console.log(
          JSON.stringify({
            row: index,
            values: sheet.getRow(index).values,
          }),
        );
      }

      console.log("\n========== RAW CSV PREVIEW ==========");

      const content = await readFile(filePath, "utf8");

      console.log(content.slice(0, 4000));
    }

    // Inspect other file formats without assuming their structure.
    else {
      const buffer = await readFile(filePath);

      console.log("\n========== UNKNOWN FILE FORMAT ==========");

      console.log({
        fileName,
        signature: buffer.subarray(0, 20).toString("hex"),
      });
    }

    console.log(`\n${kind} export inspection completed.`);
  }

  expect(writes).toHaveLength(0);

  console.log("\n========== EXPORT INSPECTION COMPLETE ==========");
});
