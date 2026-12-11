import { test, expect } from "@playwright/test";

import {
  openBulkUploadForm,
  createBulkUploadWorkbook,
  createCylinderRow,
  createPalletRow,
  protectBulkUploadRequests,
  type AssetKind,
  type AssetRow,
} from "../../../helpers/bulk-upload.helper";

test.use({
  serviceWorkers: "block",
});

type FieldValidation = {
  value: unknown;
  status: string;
  message?: string;
};

type PreviewItem = {
  row: number;
  validationStatus: string;
  [key: string]: unknown;
};

type PreviewResult = {
  success: boolean;
  data: {
    previewId: number;
    summary: {
      total: number;
      valid: number;
      invalid: number;
      kind: string;
    };
    items: PreviewItem[];
  };
};

type Scenario = {
  id: string;
  kind: AssetKind;
  name: string;

  mode:
    | "all-valid"
    | "mixed"
    | "all-invalid"
    | "duplicate-serial"
    | "duplicate-barcode"
    | "identical-records";

  expectedValid?: number;
  expectedInvalid?: number;
};

const scenarios: Scenario[] = [
  {
    id: "BU-MX-01",
    kind: "cylinder",
    name: "Three valid Cylinders",
    mode: "all-valid",
    expectedValid: 3,
    expectedInvalid: 0,
  },
  {
    id: "BU-MX-02",
    kind: "pallet",
    name: "Three valid Pallets",
    mode: "all-valid",
    expectedValid: 3,
    expectedInvalid: 0,
  },
  {
    id: "BU-MX-03",
    kind: "cylinder",
    name: "Two valid and one invalid Cylinder",
    mode: "mixed",
    expectedValid: 2,
    expectedInvalid: 1,
  },
  {
    id: "BU-MX-04",
    kind: "pallet",
    name: "Two valid and one invalid Pallet",
    mode: "mixed",
    expectedValid: 2,
    expectedInvalid: 1,
  },
  {
    id: "BU-MX-05",
    kind: "cylinder",
    name: "Three invalid Cylinders",
    mode: "all-invalid",
    expectedValid: 0,
    expectedInvalid: 3,
  },
  {
    id: "BU-MX-06",
    kind: "pallet",
    name: "Three invalid Pallets",
    mode: "all-invalid",
    expectedValid: 0,
    expectedInvalid: 3,
  },
  {
    id: "BU-DP-01",
    kind: "cylinder",
    name: "Duplicate Cylinder Serial Number",
    mode: "duplicate-serial",
  },
  {
    id: "BU-DP-02",
    kind: "cylinder",
    name: "Duplicate Cylinder Barcode",
    mode: "duplicate-barcode",
  },
  {
    id: "BU-DP-03",
    kind: "pallet",
    name: "Duplicate Pallet Serial Number",
    mode: "duplicate-serial",
  },
  {
    id: "BU-DP-04",
    kind: "pallet",
    name: "Duplicate Pallet Barcode",
    mode: "duplicate-barcode",
  },
  {
    id: "BU-DP-05",
    kind: "cylinder",
    name: "Identical Cylinder records",
    mode: "identical-records",
  },
  {
    id: "BU-DP-06",
    kind: "pallet",
    name: "Identical Pallet records",
    mode: "identical-records",
  },
];

// Generate valid baseline row
function createRow(kind: AssetKind, overrides: AssetRow = {}): AssetRow {
  return kind === "cylinder"
    ? createCylinderRow(overrides)
    : createPalletRow(overrides);
}

// Generate records according to scenario
function generateRows(scenario: Scenario): AssetRow[] {
  const first = createRow(scenario.kind);
  const second = createRow(scenario.kind);
  const third = createRow(scenario.kind);

  switch (scenario.mode) {
    case "all-valid":
      return [first, second, third];

    case "mixed":
      return [
        first,
        {
          ...second,
          "Barcode*": "",
        },
        third,
      ];

    case "all-invalid":
      return [
        {
          ...first,
          "Serial Number*": "",
        },
        {
          ...second,
          "Barcode*": "",
        },
        {
          ...third,
          "Manufacturer*": "INVALID-MANUFACTURER-999",
        },
      ];

    case "duplicate-serial":
      return [
        first,
        {
          ...second,
          "Serial Number*": first["Serial Number*"],
        },
      ];

    case "duplicate-barcode":
      return [
        first,
        {
          ...second,
          "Barcode*": first["Barcode*"],
        },
      ];

    case "identical-records":
      return [first, { ...first }];
  }
}

// Extract backend field-level validation errors
function getInvalidFields(item: PreviewItem) {
  return Object.entries(item)
    .filter(([, value]) => {
      return (
        typeof value === "object" &&
        value !== null &&
        "status" in value &&
        value.status === "invalid"
      );
    })
    .map(([field, value]) => {
      const validation = value as FieldValidation;

      return {
        field,
        value: validation.value,
        message: validation.message ?? "",
      };
    });
}

for (const scenario of scenarios) {
  test(`Admin - ${scenario.id} - ${scenario.name}`, async ({ page }) => {
    test.setTimeout(60000);

    // 1. Protect actual asset creation
    const { blockedWrites, previewRequests, previewResponses } =
      await protectBulkUploadRequests(page);

    console.log(`\n========== ${scenario.id} ==========`);

    console.log("Scenario:", scenario.name);
    console.log("Asset kind:", scenario.kind);
    console.log("Mode:", scenario.mode);

    // 2. Generate workbook rows
    const rows = generateRows(scenario);

    console.log("\n========== GENERATED ROWS ==========");

    console.table(
      rows.map((row, index) => ({
        excelRow: index + 2,
        serialNumber: row["Serial Number*"],
        barcode: row["Barcode*"],
        manufacturer: row["Manufacturer*"],
      })),
    );

    // 3. Verify fixture correctness
    const serialNumbers = rows.map((row) => row["Serial Number*"]);

    const barcodes = rows.map((row) => row["Barcode*"]);

    const duplicateSerial =
      scenario.mode === "duplicate-serial" ||
      scenario.mode === "identical-records";

    const duplicateBarcode =
      scenario.mode === "duplicate-barcode" ||
      scenario.mode === "identical-records";

    expect(new Set(serialNumbers).size).toBe(
      duplicateSerial ? rows.length - 1 : rows.length,
    );

    expect(new Set(barcodes).size).toBe(
      duplicateBarcode ? rows.length - 1 : rows.length,
    );

    for (const barcode of barcodes) {
      expect(String(barcode).length).toBeLessThanOrEqual(15);
    }

    // 4. Create Excel workbook
    const workbook = await createBulkUploadWorkbook(scenario.kind, rows, {
      fileName: `${scenario.id}-${scenario.kind}.xlsx`,
    });

    await test.info().attach(workbook.name, {
      body: workbook.buffer,
      contentType: workbook.mimeType,
    });

    // 5. Open Bulk Upload
    const { dialog, fileInput, previewButton } = await openBulkUploadForm(page);

    await expect(previewButton).toBeDisabled();

    // 6. Upload workbook
    await fileInput.setInputFiles(workbook);

    await expect(
      dialog.getByText(workbook.name, {
        exact: true,
      }),
    ).toBeVisible();

    await expect(previewButton).toBeEnabled();

    // 7. Execute Preview API
    const [response] = await Promise.all([
      page.waitForResponse(
        (response) => {
          const url = new URL(response.url());

          return (
            response.request().method() === "POST" &&
            url.origin === "https://bighorn-bottling.vercel.app" &&
            url.pathname === "/api/proxy/assets/bulk/preview"
          );
        },
        {
          timeout: 20000,
        },
      ),

      previewButton.click(),
    ]);

    await expect.poll(() => previewResponses.length).toBeGreaterThan(0);

    const result = previewResponses[0].body as PreviewResult;

    console.log("\n========== PREVIEW API RESPONSE ==========");

    console.log("HTTP Status:", response.status());

    console.log(JSON.stringify(result, null, 2));

    await test.info().attach(`${scenario.id}-api-response`, {
      body: JSON.stringify(result, null, 2),
      contentType: "application/json",
    });

    expect(response.status()).toBe(201);
    expect(result.success).toBe(true);

    expect(result.data.previewId).toBeGreaterThan(0);

    const { summary, items } = result.data;

    // 8. Validate backend row totals
    expect(summary.total).toBe(rows.length);

    expect(summary.kind).toBe(scenario.kind);

    expect(items).toHaveLength(rows.length);

    expect(summary.valid + summary.invalid).toBe(summary.total);

    // 9. Wait for complete Preview UI
    await expect(
      page.getByRole("heading", {
        name: "Bulk Upload Preview",
        exact: true,
      }),
    ).toBeVisible();

    const previewPage = page.getByRole("main");

    const table = previewPage.getByRole("table");

    await expect(table).toBeVisible();

    await expect(
      table.getByRole("cell", {
        name: /Loading preview/i,
      }),
    ).toHaveCount(0);

    await expect(table.getByRole("row")).toHaveCount(rows.length + 1);

    // 10. Inspect backend validation per row
    const rowResults = items.map((item) => ({
      excelRow: item.row,

      validationStatus: item.validationStatus,

      serialNumber: (item.serialNumber as FieldValidation)?.value,

      barcode: (item.barcode as FieldValidation)?.value,

      invalidFields: getInvalidFields(item),
    }));

    console.log("\n========== ROW VALIDATION RESULTS ==========");

    console.table(
      rowResults.map((row) => ({
        excelRow: row.excelRow,
        status: row.validationStatus,
        serialNumber: row.serialNumber,
        barcode: row.barcode,
        invalidFields: row.invalidFields.map((field) => field.field).join(", "),
        errors: row.invalidFields.map((field) => field.message).join(" | "),
      })),
    );

    // 11. Validate API summary against item statuses
    const validItems = items.filter(
      (item) => item.validationStatus === "valid",
    );

    const invalidItems = items.filter(
      (item) => item.validationStatus === "invalid",
    );

    expect(validItems).toHaveLength(summary.valid);

    expect(invalidItems).toHaveLength(summary.invalid);

    // 12. Validate row-level UI consistency
    for (const item of items) {
      const uiRow = table.getByRole("row").filter({
        has: page.getByRole("cell", {
          name: String(item.row),
          exact: true,
        }),
      });

      await expect(uiRow).toHaveCount(1);

      await expect(
        uiRow.getByRole("cell", {
          name: item.validationStatus === "valid" ? "Valid" : "Invalid",
          exact: true,
        }),
      ).toBeVisible();
    }

    // 13. Verify final Upload button
    const uploadButton = previewPage.getByRole("button", {
      name: /^Upload \d+ Valid Rows?$/i,
    });

    await expect(uploadButton).toBeVisible();

    const expectedButtonText =
      `Upload ${summary.valid} Valid ` + (summary.valid === 1 ? "Row" : "Rows");

    await expect(uploadButton).toHaveText(expectedButtonText);

    if (summary.valid > 0) {
      await expect(uploadButton).toBeEnabled();
    } else {
      await expect(uploadButton).toBeDisabled();
    }

    // 14. Capture evidence before business assertions
    await page.screenshot({
      path: test.info().outputPath(`${scenario.id}-preview.png`),
      fullPage: true,
    });

    await test.info().attach(`${scenario.id}-validation-results`, {
      body: JSON.stringify(
        {
          scenario,
          summary,
          rowResults,
          snapshot: await previewPage.ariaSnapshot(),
          uploadButtonText: await uploadButton.innerText(),
          uploadEnabled: await uploadButton.isEnabled(),
          blockedWrites,
        },
        null,
        2,
      ),
      contentType: "application/json",
    });

    // 15. Validate expected business behavior
    if (
      scenario.mode === "all-valid" ||
      scenario.mode === "mixed" ||
      scenario.mode === "all-invalid"
    ) {
      expect.soft(summary.valid).toBe(scenario.expectedValid);

      expect.soft(summary.invalid).toBe(scenario.expectedInvalid);
    }

    // Mixed records: only the second data row is invalid
    if (scenario.mode === "mixed") {
      const expectedInvalidRow = items.find((item) => item.row === 3);

      expect.soft(invalidItems.map((item) => item.row)).toEqual([3]);

      expect.soft(expectedInvalidRow?.barcode).toMatchObject({
        status: "invalid",
        message: expect.stringMatching(/required/i),
      });
    }

    // All-invalid records: verify intended field errors
    if (scenario.mode === "all-invalid") {
      const expectedErrors = [
        {
          row: 2,
          field: "serialNumber",
        },
        {
          row: 3,
          field: "barcode",
        },
        {
          row: 4,
          field: "manufacturer",
        },
      ];

      for (const expectedError of expectedErrors) {
        const item = items.find((item) => item.row === expectedError.row);

        expect.soft(item?.[expectedError.field]).toMatchObject({
          status: "invalid",
        });
      }
    }

    // Duplicate record validation
    if (duplicateSerial || duplicateBarcode) {
      const duplicateErrors = rowResults.flatMap((row) => row.invalidFields);

      console.log("\n========== DUPLICATE VALIDATION ==========");

      console.table(duplicateErrors);

      // Both conflicting records must not be accepted.
      expect
        .soft(summary.valid, "Duplicate records must not both be valid")
        .toBeLessThan(rows.length);

      expect.soft(summary.invalid).toBeGreaterThanOrEqual(1);

      const expectedFields: string[] = [];

      if (duplicateSerial) {
        expectedFields.push("serialNumber");
      }

      if (duplicateBarcode) {
        expectedFields.push("barcode");
      }

      expect
        .soft(
          duplicateErrors.some((error) => expectedFields.includes(error.field)),
          "An identifier involved in the duplicate should be invalid",
        )
        .toBe(true);
    }

    // 16. Verify network protection
    expect(previewRequests).toHaveLength(1);

    expect(previewResponses).toHaveLength(1);

    expect(blockedWrites).toHaveLength(0);

    // 17. Final execution summary
    console.log("\n========== FINAL SUMMARY ==========");

    console.table([
      {
        testId: scenario.id,
        mode: scenario.mode,
        kind: scenario.kind,
        totalRows: summary.total,
        validRows: summary.valid,
        invalidRows: summary.invalid,
        uploadButton: await uploadButton.innerText(),
        uploadEnabled: await uploadButton.isEnabled(),
        blockedWrites: blockedWrites.length,
      },
    ]);

    // Never click the final Upload button.

    console.log(`\n${scenario.id} execution: COMPLETED`);
  });
}
