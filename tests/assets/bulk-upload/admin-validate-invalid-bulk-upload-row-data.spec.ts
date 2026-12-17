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

type Scenario = {
  id: string;
  kind: AssetKind;
  name: string;
  overrides: AssetRow;
  positiveControl?: boolean;
  expectedField?: string;
};

const scenarios: Scenario[] = [
  {
    id: "BU-RV-PC-01",
    kind: "cylinder",
    name: "Valid Cylinder control",
    overrides: {},
    positiveControl: true,
  },
  {
    id: "BU-RV-PC-02",
    kind: "pallet",
    name: "Valid Pallet control",
    overrides: {},
    positiveControl: true,
  },
  {
    id: "BU-RV-01",
    kind: "cylinder",
    name: "Empty Serial Number",
    overrides: {
      "Serial Number*": "",
    },
    expectedField: "Serial Number",
  },
  {
    id: "BU-RV-02",
    kind: "cylinder",
    name: "Empty Barcode",
    overrides: {
      "Barcode*": "",
    },
    expectedField: "Barcode",
  },
  {
    id: "BU-RV-03",
    kind: "cylinder",
    name: "Invalid Branch",
    overrides: {
      "Branch*": "INVALID-BRANCH-999",
    },
    expectedField: "Branch",
  },
  {
    id: "BU-RV-04",
    kind: "cylinder",
    name: "Invalid Product Code",
    overrides: {
      "Product Code*": "INVALID-PRODUCT-999",
    },
    expectedField: "Product Code",
  },
  {
    id: "BU-RV-05",
    kind: "cylinder",
    name: "Invalid Manufacturer",
    overrides: {
      "Manufacturer*": "INVALID-MANUFACTURER-999",
    },
    expectedField: "Manufacturer",
  },
  {
    id: "BU-RV-06",
    kind: "cylinder",
    name: "Latest Test Date before Manufacture Date",
    overrides: {
      "Mfg Date*": new Date("2020-03-01T00:00:00Z"),
      "Last Test Date*": new Date("2019-03-01T00:00:00Z"),
      "Re-test Date*": new Date("2030-03-01T00:00:00Z"),
    },
    expectedField: "Latest Test Date",
  },
  {
    id: "BU-RV-07",
    kind: "cylinder",
    name: "Retest Date before Latest Test Date",
    overrides: {
      "Mfg Date*": new Date("2020-03-01T00:00:00Z"),
      "Last Test Date*": new Date("2025-03-01T00:00:00Z"),
      "Re-test Date*": new Date("2024-03-01T00:00:00Z"),
    },
    expectedField: "Retest Date",
  },
  {
    id: "BU-RV-08",
    kind: "cylinder",
    name: "Retest Date equal to Latest Test Date",
    overrides: {
      "Mfg Date*": new Date("2020-03-01T00:00:00Z"),
      "Last Test Date*": new Date("2025-03-01T00:00:00Z"),
      "Re-test Date*": new Date("2025-03-01T00:00:00Z"),
    },
    expectedField: "Retest Date",
  },
  {
    id: "BU-RV-09",
    kind: "cylinder",
    name: "Retest Date before Manufacture Date",
    overrides: {
      "Mfg Date*": new Date("2020-03-01T00:00:00Z"),
      "Last Test Date*": new Date("2025-03-01T00:00:00Z"),
      "Re-test Date*": new Date("2019-03-01T00:00:00Z"),
    },
    expectedField: "Retest Date",
  },
  {
    id: "BU-RV-10",
    kind: "cylinder",
    name: "Invalid manufacture date format",
    overrides: {
      "Mfg Date*": "INVALID-DATE",
    },
    expectedField: "Manufacture Date",
  },
  {
    id: "BU-RV-11",
    kind: "pallet",
    name: "Empty Pallet Serial Number",
    overrides: {
      "Serial Number*": "",
    },
    expectedField: "Serial Number",
  },
  {
    id: "BU-RV-12",
    kind: "pallet",
    name: "Empty Pallet Barcode",
    overrides: {
      "Barcode*": "",
    },
    expectedField: "Barcode",
  },
  {
    id: "BU-RV-13",
    kind: "pallet",
    name: "Invalid Pallet Asset Type",
    overrides: {
      "Asset Type*": "INVALID-ASSET-TYPE-999",
    },
    expectedField: "Asset Type",
  },
  {
    id: "BU-RV-14",
    kind: "pallet",
    name: "Invalid Pallet Manufacturer",
    overrides: {
      "Manufacturer*": "INVALID-MANUFACTURER-999",
    },
    expectedField: "Manufacturer",
  },
  {
    id: "BU-RV-15",
    kind: "pallet",
    name: "Barcode exceeding 15 characters",
    overrides: {
      "Barcode*": "1234567890123456",
    },
    expectedField: "Barcode",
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
  test(`Admin - ${scenario.id} - ${scenario.name}`, async ({ page }) => {
    test.setTimeout(60000);

    // 1. Protect against actual asset creation
    const { blockedWrites, previewRequests, previewResponses } =
      await protectBulkUploadRequests(page);

    console.log(`\n========== ${scenario.id} ==========`);

    console.log("Scenario:", scenario.name);
    console.log("Asset type:", scenario.kind);
    console.log(
      "Expected invalid field:",
      scenario.expectedField ?? "(positive control)",
    );

    // 2. Open Bulk Upload form
    const { dialog, fileInput, previewButton } = await openBulkUploadForm(page);

    await expect(previewButton).toBeDisabled();

    // 3. Generate workbook row
    const row =
      scenario.kind === "cylinder"
        ? createCylinderRow(scenario.overrides)
        : createPalletRow(scenario.overrides);

    console.log("\n========== GENERATED ROW ==========");

    console.table(row);

    const workbook = await createBulkUploadWorkbook(scenario.kind, [row], {
      fileName: `${scenario.id}-${scenario.kind}.xlsx`,
    });

    await test.info().attach(workbook.name, {
      body: workbook.buffer,
      contentType: workbook.mimeType,
    });

    // 4. Upload Excel workbook
    await fileInput.setInputFiles(workbook);

    await expect(
      dialog.getByText(workbook.name, {
        exact: true,
      }),
    ).toBeVisible();

    await expect(previewButton).toBeEnabled();

    // 5. Capture actual Preview API response
    const [previewResponse] = await Promise.all([
      page.waitForResponse(
        (response) => {
          const url = new URL(response.url());

          return (
            response.request().method() === "POST" &&
            url.origin === "https://bighorn-bottling.vercel.app" &&
            url.pathname === "/api/proxy/assets/bulk/preview"
          );
        },
        { timeout: 20000 },
      ),

      previewButton.click(),
    ]);

    await expect.poll(() => previewResponses.length).toBeGreaterThan(0);

    const responseStatus = previewResponse.status();

    const responseBody = previewResponses[0].body;

    console.log("\n========== PREVIEW API RESPONSE ==========");

    console.log("HTTP Status:", responseStatus);

    console.log(JSON.stringify(responseBody, null, 2));

    // Authentication failures and server failures
    // are not successful validation results.
    expect(responseStatus).not.toBe(401);
    expect(responseStatus).not.toBe(403);
    expect(responseStatus).toBeLessThan(500);

    await expect(
      page.getByRole("heading", {
        name: "Bulk Upload Preview",
        exact: true,
      }),
    ).toBeVisible({
      timeout: 15000,
    });

    const previewPage = page.getByRole("main");

    await expect(previewPage).toBeVisible();

    await expect(previewPage.getByRole("table")).toBeVisible();

    await expect(
      previewPage.getByRole("cell", {
        name: /Loading preview/i,
      }),
    ).toHaveCount(0);

    await expect(previewPage.getByRole("table").getByRole("row")).toHaveCount(
      2,
    );

    // 6. Inspect validation messages
    const validationMessages = (
      await page
        .locator(
          '[role="alert"], [data-error], .text-red-500, .text-destructive, [data-sonner-toast]',
        )
        .allTextContents()
    )
      .map((message) => message.trim())
      .filter(Boolean);

    console.log("\n========== VALIDATION MESSAGES ==========");

    console.log(validationMessages);

    // 7. Inspect Preview page
    const snapshots = [await previewPage.ariaSnapshot()];

    console.log("\n========== PREVIEW SNAPSHOT ==========");

    console.log(snapshots.join("\n"));

    // 8. Inspect Preview tables
    const tables = previewPage.getByRole("table");

    await expect(tables).toHaveCount(1);

    const tableContents = [await tables.innerText()];

    console.log("\n========== PREVIEW TABLES ==========");

    console.log(tableContents);

    // 9. Inspect final Upload button
    const uploadButton = previewPage.getByRole("button", {
      name: /^Upload \d+ Valid Rows?$/i,
    });

    await expect(uploadButton).toHaveCount(1);

    await expect(uploadButton).toBeVisible();

    const enabledCreationButtons: string[] = [];

    if (await uploadButton.isEnabled()) {
      enabledCreationButtons.push(await uploadButton.innerText());
    }

    console.log("\n========== FINAL UPLOAD BUTTON ==========");

    console.table([
      {
        text: await uploadButton.innerText(),
        enabled: await uploadButton.isEnabled(),
      },
    ]);

    // 10. Capture screenshots
    await page.screenshot({
      path: test.info().outputPath(`${scenario.id}-preview-result.png`),
      fullPage: true,
    });

    // 11. Attach evidence
    await test.info().attach(`${scenario.id}-validation-result`, {
      body: JSON.stringify(
        {
          scenario,
          row,
          responseStatus,
          responseBody,
          validationMessages,
          snapshots,
          tableContents,
          enabledCreationButtons,
          previewRequests,
          blockedWrites,
        },
        null,
        2,
      ),
      contentType: "application/json",
    });

    // 12. Verify network behavior
    expect(previewRequests).toHaveLength(1);
    expect(previewResponses).toHaveLength(1);
    expect(blockedWrites).toHaveLength(0);

    // 13. Validate actual Preview API results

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

    expect(responseStatus).toBe(201);

    const result = responseBody as PreviewResult;

    expect(result.success).toBe(true);

    expect(result.data.previewId).toBeGreaterThan(0);

    const { summary, items } = result.data;

    expect(summary.total).toBe(1);
    expect(summary.kind).toBe(scenario.kind);
    expect(items).toHaveLength(1);

    const previewItem = items[0];

    expect(previewItem.row).toBe(2);

    const invalidFields = Object.entries(previewItem)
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

    console.log("\n========== INVALID FIELDS ==========");

    console.table(invalidFields);

    console.log("\n========== API VALIDATION SUMMARY ==========");

    console.table(summary);

    // Positive controls
    if (scenario.positiveControl) {
      expect(summary.valid).toBe(1);
      expect(summary.invalid).toBe(0);

      expect(previewItem.validationStatus).toBe("valid");

      expect(invalidFields).toHaveLength(0);

      await expect(uploadButton).toHaveText("Upload 1 Valid Row");

      await expect(uploadButton).toBeEnabled();

      await expect(
        tables.getByRole("cell", {
          name: "Valid",
          exact: true,
        }),
      ).toBeVisible();
    } else {
      // Negative scenarios
      expect(summary.valid).toBe(0);
      expect(summary.invalid).toBe(1);

      expect(previewItem.validationStatus).toBe("invalid");

      expect(invalidFields.length).toBeGreaterThan(0);

      await expect(uploadButton).toHaveText("Upload 0 Valid Rows");

      await expect(uploadButton).toBeDisabled();

      await expect(
        tables.getByRole("cell", {
          name: "Invalid",
          exact: true,
        }),
      ).toBeVisible();
    }

    console.log("API and UI validation consistency: PASSED");

    // 14. Print final summary
    console.log("\n========== ROW VALIDATION SUMMARY ==========");

    console.table([
      {
        testId: scenario.id,
        kind: scenario.kind,
        positiveControl: scenario.positiveControl ?? false,
        expectedInvalidField: scenario.expectedField ?? "(none)",
        httpStatus: responseStatus,
        validationMessages: validationMessages.length,
        enabledCreationButtons: enabledCreationButtons.join(", ") || "(none)",
        previewRequests: previewRequests.length,
        blockedWrites: blockedWrites.length,
      },
    ]);

    // Never click final creation.
    // Playwright handles context cleanup.

    console.log(`\n${scenario.id} execution: COMPLETED`);
  });
}
