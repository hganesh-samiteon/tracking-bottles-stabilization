import { test, expect } from "@playwright/test";
import ExcelJS from "exceljs";

import { mkdir } from "node:fs/promises";
import path from "node:path";

import { openAddAssetForm } from "../../../helpers/cylinder-form.helper";

test.use({
  serviceWorkers: "block",
  acceptDownloads: true,
});

const scenarios = [
  {
    id: "BU-TD-01",
    name: "Cylinder Template",
    fileName: "cylinder-template.xlsx",
  },
  {
    id: "BU-TD-02",
    name: "Pallet Template",
    fileName: "pallet-template.xlsx",
  },
];

for (const scenario of scenarios) {
/**
 * Test ID: Each scenario's original ID appears in its generated title and source data
 * Role: Admin
 * Module: Asset Bulk Upload
 * Objective: Exercise each generated case using its scenario data while preserving the original ID, role, inputs, and assertions.
 * Steps: Apply each scenario data record's role, identifier, description, and inputs to the shared test flow.
 * Expected Result: Each generated case satisfies the assertions for its declared scenario data; an intercepted request does not imply persistence.
 * Data Safety: Allow only the narrowly scoped Bulk Upload preview request; persistent upload and unrelated writes remain blocked.
 */
  test(`Admin - ${scenario.id} - Download ${scenario.name}`, async ({
    page,
  }) => {
    const blockedWrites: string[] = [];

    // 1. Prevent all write requests
    await page.context().route("**/*", async (route) => {
      const request = route.request();

      if (["GET", "HEAD", "OPTIONS"].includes(request.method())) {
        await route.continue();
        return;
      }

      blockedWrites.push(
        `${request.method()} ${new URL(request.url()).pathname}`,
      );

      await route.abort("blockedbyclient");
    });

    // 2. Open Bulk Upload form
    const dialog = await openAddAssetForm(page);

    await expect(
      dialog.getByRole("radio", {
        name: "Bulk Upload",
        exact: true,
      }),
    ).toBeChecked();

    console.log(`\n========== ${scenario.id} ==========`);

    // 3. Locate Template download button
    const downloadButton = dialog.getByRole("button", {
      name: scenario.name,
      exact: true,
    });

    await expect(downloadButton).toBeVisible();
    await expect(downloadButton).toBeEnabled();

    // 4. Trigger download
    const [download] = await Promise.all([
      page.waitForEvent("download", {
        timeout: 20000,
      }),
      downloadButton.click(),
    ]);

    const suggestedFilename = download.suggestedFilename();

    console.log("\n========== DOWNLOAD DETAILS ==========");

    console.log("Template:", scenario.name);
    console.log("Downloaded filename:", suggestedFilename);

    expect(suggestedFilename).toMatch(/\.xlsx$/i);

    expect(await download.failure()).toBeNull();

    // 5. Save original Template for future tests
    const fixtureDirectory = path.resolve(
      "fixtures",
      "bulk-upload",
      "templates",
    );

    await mkdir(fixtureDirectory, {
      recursive: true,
    });

    const savedFilePath = path.join(fixtureDirectory, scenario.fileName);

    await download.saveAs(savedFilePath);

    console.log("Saved file:", savedFilePath);

    // 6. Load the downloaded Excel workbook
    const workbook = new ExcelJS.Workbook();

    await workbook.xlsx.readFile(savedFilePath);

    const worksheets = workbook.worksheets;

    expect(
      worksheets.length,
      "Template should include a data and lookup sheet",
    ).toBeGreaterThanOrEqual(2);

    // 7. Inspect workbook structure
    console.log("\n========== WORKBOOK STRUCTURE ==========");

    console.table(
      worksheets.map((sheet) => ({
        sheetName: sheet.name,
        rowCount: sheet.rowCount,
        columnCount: sheet.columnCount,
        actualRowCount: sheet.actualRowCount,
        actualColumnCount: sheet.actualColumnCount,
        visibility: sheet.state,
      })),
    );

    const inspectionResults: {
      sheetName: string;
      headers: string[];
      rows: {
        rowNumber: number;
        values: string[];
      }[];
    }[] = [];

    // 8. Inspect each worksheet
    for (const sheet of worksheets) {
      console.log(`\n========== SHEET: ${sheet.name} ==========`);

      const headers: string[] = [];

      sheet.getRow(1).eachCell({ includeEmpty: true }, (cell) => {
        headers.push(cell.text.trim());
      });

      console.log("Headers:");

      console.table(
        headers.map((header, index) => ({
          column: index + 1,
          header,
        })),
      );

      const rows: {
        rowNumber: number;
        values: string[];
      }[] = [];

      // Inspect first 15 populated rows
      sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
        if (rowNumber > 15) {
          return;
        }

        const values: string[] = [];

        row.eachCell({ includeEmpty: true }, (cell) => {
          values.push(cell.text);
        });

        rows.push({
          rowNumber,
          values,
        });
      });

      console.log("Sample rows:");

      console.log(JSON.stringify(rows, null, 2));

      // 9. Inspect Excel data validation rules
      const validationRules: {
        cell: string;
        rule: unknown;
      }[] = [];

      // Inspect validation rules in first 20 rows
      for (let rowNumber = 2; rowNumber <= 20; rowNumber++) {
        for (
          let columnNumber = 1;
          columnNumber <= sheet.columnCount;
          columnNumber++
        ) {
          const cell = sheet.getCell(rowNumber, columnNumber);

          const validation = cell.dataValidation;

          if (validation && validation.type) {
            validationRules.push({
              cell: cell.address,
              rule: validation,
            });
          }
        }
      }

      console.log("\nData validation rules:");

      console.log(JSON.stringify(validationRules.slice(0, 20), null, 2));

      inspectionResults.push({
        sheetName: sheet.name,
        headers,
        rows,
      });
    }

    // 10. Verify the primary worksheet contains headers
    const primarySheet = worksheets[0];

    const primaryHeaders = inspectionResults[0].headers;

    expect(primaryHeaders.length).toBeGreaterThan(0);

    expect(primaryHeaders.some((header) => header.length > 0)).toBe(true);

    // 11. Attach original Excel file
    await test.info().attach(scenario.fileName, {
      path: savedFilePath,
      contentType:
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    // 12. Attach workbook inspection results
    await test.info().attach(`${scenario.id}-workbook-inspection`, {
      body: JSON.stringify(inspectionResults, null, 2),
      contentType: "application/json",
    });

    // 13. Ensure no database write attempts
    expect(blockedWrites).toHaveLength(0);

    // 14. Print final summary
    console.log("\n========== TEMPLATE DOWNLOAD SUMMARY ==========");

    console.table([
      {
        testId: scenario.id,
        template: scenario.name,
        downloaded: true,
        workbookReadable: true,
        worksheetCount: worksheets.length,
        primarySheet: primarySheet.name,
        headerCount: primaryHeaders.length,
        blockedWriteCount: blockedWrites.length,
      },
    ]);

    console.log("Blocked writes:", blockedWrites);

    console.log(`\n${scenario.id} execution: COMPLETED`);
  });
}
