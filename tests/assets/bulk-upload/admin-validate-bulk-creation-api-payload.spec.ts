import { test, expect } from "@playwright/test";

import {
  openBulkUploadForm,
  createBulkUploadWorkbook,
  createCylinderRow,
  createPalletRow,
  type AssetKind,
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
  serialNumber: FieldValidation;
  barcode: FieldValidation;
  isPallet: FieldValidation;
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

type CapturedRequest = {
  method: string;
  endpoint: string;
  contentType: string;
  payload: unknown;
};

const scenarios: {
  id: string;
  name: string;
  kind: AssetKind;
  mixed: boolean;
}[] = [
  {
    id: "BU-CP-01",
    name: "Bulk creation payload for valid Cylinders",
    kind: "cylinder",
    mixed: false,
  },
  {
    id: "BU-CP-02",
    name: "Bulk creation payload for valid Pallets",
    kind: "pallet",
    mixed: false,
  },
  {
    id: "BU-CP-03",
    name: "Bulk creation payload for mixed Cylinders",
    kind: "cylinder",
    mixed: true,
  },
  {
    id: "BU-CP-04",
    name: "Bulk creation payload for mixed Pallets",
    kind: "pallet",
    mixed: true,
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

    const capturedRequests: CapturedRequest[] = [];

    let previewRequestCount = 0;

    const blockedWrites: string[] = [];

    let finalUploadStarted = false;

    // 1. Network protection
    await page.context().route("**/*", async (route) => {
      const request = route.request();

      const method = request.method();

      const url = new URL(request.url());

      if (["GET", "HEAD", "OPTIONS"].includes(method)) {
        await route.continue();
        return;
      }

      // Allow only the known Preview API
      if (
        !finalUploadStarted &&
        method === "POST" &&
        url.origin === "https://bighorn-bottling.vercel.app" &&
        url.pathname === "/api/proxy/assets/bulk/preview"
      ) {
        previewRequestCount++;

        await route.continue();
        return;
      }

      // Block all other write requests.
      blockedWrites.push(`${method} ${url.pathname}`);

      try {
        if (finalUploadStarted) {
          let payload: unknown;

          try {
            payload = request.postDataJSON();
          } catch {
            payload = request.postData();
          }

          capturedRequests.push({
            method,
            endpoint: url.pathname,
            contentType: request.headers()["content-type"] ?? "",
            payload,
          });
        }
      } finally {
        await route.abort("blockedbyclient");
      }
    });

    console.log(`\n========== ${scenario.id} ==========`);

    console.log("Scenario:", scenario.name);

    // 2. Generate workbook
    const createRow =
      scenario.kind === "cylinder" ? createCylinderRow : createPalletRow;

    const rows = [createRow(), createRow(), createRow()];

    if (scenario.mixed) {
      rows[1]["Barcode*"] = "";
    }

    const expectedValidCount = scenario.mixed ? 2 : 3;

    const expectedInvalidCount = scenario.mixed ? 1 : 0;

    console.log("\n========== GENERATED RECORDS ==========");

    console.table(
      rows.map((row, index) => ({
        excelRow: index + 2,
        serialNumber: row["Serial Number*"],
        barcode: row["Barcode*"],
      })),
    );

    expect(new Set(rows.map((row) => row["Serial Number*"])).size).toBe(3);

    expect(new Set(rows.map((row) => row["Barcode*"])).size).toBe(3);

    const workbook = await createBulkUploadWorkbook(scenario.kind, rows, {
      fileName: `${scenario.id}-${scenario.kind}.xlsx`,
    });

    await test.info().attach(workbook.name, {
      body: workbook.buffer,
      contentType: workbook.mimeType,
    });

    // 3. Open Bulk Upload form
    const { dialog, fileInput, previewButton } = await openBulkUploadForm(page);

    await fileInput.setInputFiles(workbook);

    await expect(
      dialog.getByText(workbook.name, {
        exact: true,
      }),
    ).toBeVisible();

    await expect(previewButton).toBeEnabled();

    // 4. Execute Preview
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

    expect(previewResponse.status()).toBe(201);

    const result = (await previewResponse.json()) as PreviewResult;

    console.log("\n========== PREVIEW RESPONSE ==========");

    console.log(JSON.stringify(result, null, 2));

    expect(result.success).toBe(true);

    const { previewId, summary, items } = result.data;

    expect(previewId).toBeGreaterThan(0);

    expect(summary.total).toBe(3);
    expect(summary.kind).toBe(scenario.kind);

    expect(summary.valid).toBe(expectedValidCount);

    expect(summary.invalid).toBe(expectedInvalidCount);

    expect(items).toHaveLength(3);

    // 5. Identify eligible records
    const validItems = items.filter(
      (item) => item.validationStatus === "valid",
    );

    const invalidItems = items.filter(
      (item) => item.validationStatus === "invalid",
    );

    const validRowNumbers = validItems.map((item) => item.row);

    const invalidRowNumbers = invalidItems.map((item) => item.row);

    const validSerialNumbers = validItems.map(
      (item) => item.serialNumber.value,
    );

    const invalidSerialNumbers = invalidItems.map(
      (item) => item.serialNumber.value,
    );

    expect(validItems).toHaveLength(expectedValidCount);

    expect(invalidItems).toHaveLength(expectedInvalidCount);

    expect(validRowNumbers).toEqual(scenario.mixed ? [2, 4] : [2, 3, 4]);

    expect(invalidRowNumbers).toEqual(scenario.mixed ? [3] : []);

    for (const item of validItems) {
      expect(item.isPallet.value).toBe(scenario.kind === "pallet");
    }

    console.log("\n========== ELIGIBLE RECORDS ==========");

    console.log("Preview ID:", previewId);

    console.log("Valid row numbers:", validRowNumbers);

    console.log("Invalid row numbers:", invalidRowNumbers);

    console.log("Valid serial numbers:", validSerialNumbers);

    console.log("Invalid serial numbers:", invalidSerialNumbers);

    // 6. Wait for Preview UI
    await expect(
      page.getByRole("heading", {
        name: "Bulk Upload Preview",
        exact: true,
      }),
    ).toBeVisible();

    const previewPage = page.getByRole("main");

    const table = previewPage.getByRole("table");

    await expect(table).toBeVisible();

    await expect(table.getByRole("row")).toHaveCount(4);

    await expect(
      table.getByRole("cell", {
        name: "Valid",
        exact: true,
      }),
    ).toHaveCount(expectedValidCount);

    await expect(
      table.getByRole("cell", {
        name: "Invalid",
        exact: true,
      }),
    ).toHaveCount(expectedInvalidCount);

    // 7. Locate final Upload button
    const uploadButton = previewPage.getByRole("button", {
      name: `Upload ${expectedValidCount} Valid Rows`,
      exact: true,
    });

    await expect(uploadButton).toBeEnabled();

    expect(blockedWrites).toHaveLength(0);

    await page.screenshot({
      path: test.info().outputPath(`${scenario.id}-before-final-upload.png`),
      fullPage: true,
    });

    // 8. Attempt final Upload.
    // Every non-read request is blocked from this point.
    finalUploadStarted = true;

    console.log("\n========== FINAL UPLOAD ==========");

    await uploadButton.click();

    // Some implementations may display confirmation.
    const confirmationDialog = page.getByRole("dialog");

    const confirmationButton = confirmationDialog.getByRole("button", {
      name: /^(confirm|upload|yes|proceed)(\s|$)/i,
    });

    // Wait for either a request or a confirmation button.
    await expect
      .poll(
        async () =>
          capturedRequests.length > 0 || (await confirmationButton.count()) > 0,
        {
          timeout: 15000,
        },
      )
      .toBe(true);

    if (
      capturedRequests.length === 0 &&
      (await confirmationButton.count()) > 0
    ) {
      await expect(confirmationButton).toHaveCount(1);

      await expect(confirmationButton).toBeEnabled();

      console.log("Confirmation dialog detected");

      console.log(await confirmationDialog.ariaSnapshot());

      // Network protection remains active.
      await confirmationButton.click();
    }

    await expect
      .poll(() => capturedRequests.length, {
        timeout: 15000,
      })
      .toBeGreaterThan(0);

    // 9. Inspect captured request
    console.log("\n========== CAPTURED WRITE REQUESTS ==========");

    console.log(JSON.stringify(capturedRequests, null, 2));

    const bulkRequest = capturedRequests.find(
      (request) =>
        request.method === "POST" && /\/assets(?:\/|$)/.test(request.endpoint),
    );

    expect(
      bulkRequest,
      "Expected a blocked asset creation POST request",
    ).toBeDefined();

    console.log("\n========== BULK CREATION PAYLOAD ==========");

    console.log(JSON.stringify(bulkRequest, null, 2));

    // 10. Inspect payload representation
    const payloadText = JSON.stringify(bulkRequest?.payload ?? null);

    const includedValidSerialNumbers = validSerialNumbers.filter(
      (serialNumber) =>
        typeof serialNumber === "string" && payloadText.includes(serialNumber),
    );

    const includedInvalidSerialNumbers = invalidSerialNumbers.filter(
      (serialNumber) =>
        typeof serialNumber === "string" && payloadText.includes(serialNumber),
    );

    console.log("\n========== PAYLOAD INSPECTION ==========");

    console.log("Preview ID from Preview API:", previewId);

    console.log(
      "Valid identifiers present in payload:",
      includedValidSerialNumbers,
    );

    console.log(
      "Invalid identifiers present in payload:",
      includedInvalidSerialNumbers,
    );

    // 11. Capture complete evidence
    await test.info().attach(`${scenario.id}-creation-payload`, {
      body: JSON.stringify(
        {
          scenario,
          previewId,
          summary,
          validRowNumbers,
          invalidRowNumbers,
          validItems,
          invalidItems,
          capturedRequests,
          includedValidSerialNumbers,
          includedInvalidSerialNumbers,
          blockedWrites,
        },
        null,
        2,
      ),
      contentType: "application/json",
    });

    // 12. Network assertions
    expect(previewRequestCount).toBe(1);

    expect(blockedWrites.length).toBeGreaterThanOrEqual(1);

    expect(bulkRequest?.method).toBe("POST");

    // 13. Final summary
    console.log("\n========== FINAL SUMMARY ==========");

    console.table([
      {
        testId: scenario.id,
        kind: scenario.kind,
        totalRows: summary.total,
        validRows: summary.valid,
        invalidRows: summary.invalid,
        previewId,
        capturedEndpoint: bulkRequest?.endpoint,
        capturedMethod: bulkRequest?.method,
        blockedWrites: blockedWrites.length,
        finalWriteForwarded: false,
      },
    ]);

    console.log("Blocked writes:", blockedWrites);

    console.log(`\n${scenario.id} execution: COMPLETED`);

    // Automatic context cleanup.
  });
}
