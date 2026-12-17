import { test, expect } from "@playwright/test";

import {
  openBulkUploadForm,
  createBulkUploadWorkbook,
  createCylinderRow,
  createPalletRow,
  protectBulkUploadRequests,
  type AssetKind,
} from "../../../helpers/bulk-upload.helper";

test.use({
  serviceWorkers: "block",
});

const scenarios: {
  id: string;
  kind: AssetKind;
  name: string;
  emptyWorkbook?: boolean;
  omitHeaders?: string[];
}[] = [
  {
    id: "BU-EC-01",
    kind: "cylinder",
    name: "Empty Cylinder workbook",
    emptyWorkbook: true,
  },
  {
    id: "BU-EC-02",
    kind: "pallet",
    name: "Empty Pallet workbook",
    emptyWorkbook: true,
  },
  {
    id: "BU-EC-03",
    kind: "cylinder",
    name: "Missing Cylinder Serial Number column",
    omitHeaders: ["Serial Number*"],
  },
  {
    id: "BU-EC-04",
    kind: "cylinder",
    name: "Missing Cylinder Barcode column",
    omitHeaders: ["Barcode*"],
  },
  {
    id: "BU-EC-05",
    kind: "cylinder",
    name: "Missing Cylinder Product Code column",
    omitHeaders: ["Product Code*"],
  },
  {
    id: "BU-EC-06",
    kind: "pallet",
    name: "Missing Pallet Serial Number column",
    omitHeaders: ["Serial Number*"],
  },
  {
    id: "BU-EC-07",
    kind: "pallet",
    name: "Missing Pallet Asset Type column",
    omitHeaders: ["Asset Type*"],
  },
  {
    id: "BU-EC-08",
    kind: "pallet",
    name: "Missing Pallet Manufacturer column",
    omitHeaders: ["Manufacturer*"],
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
    const {
      blockedWrites,
      previewRequests,
      previewResponses,
    } = await protectBulkUploadRequests(page);

    console.log(`\n========== ${scenario.id} ==========`);

    console.log("Scenario:", scenario.name);
    console.log("Asset type:", scenario.kind);

    // 2. Open Bulk Upload form
    const { fileInput, previewButton } = await openBulkUploadForm(page);

    await expect(previewButton).toBeDisabled();

    // 3. Generate Excel test data
    const rows = scenario.emptyWorkbook
      ? []
      : [
          scenario.kind === "cylinder"
            ? createCylinderRow()
            : createPalletRow(),
        ];

    const workbook = await createBulkUploadWorkbook(scenario.kind, rows, {
      omitHeaders: scenario.omitHeaders,
      fileName: `${scenario.id}-${scenario.kind}.xlsx`,
    });

    console.log("\n========== GENERATED WORKBOOK ==========");

    console.log("File name:", workbook.name);
    console.log("Data rows:", rows.length);
    console.log("Omitted headers:", scenario.omitHeaders ?? []);
    console.log("File size:", workbook.buffer.length);

    await test.info().attach(workbook.name, {
      body: workbook.buffer,
      contentType: workbook.mimeType,
    });

    // 4. Upload generated workbook
    await fileInput.setInputFiles(workbook);

    // 5. Inspect selected file
    const selectedFiles = await fileInput.evaluate(
      (element: HTMLInputElement) =>
        Array.from(element.files ?? []).map((file) => ({
          name: file.name,
          size: file.size,
        })),
    );

    console.log("\n========== SELECTED FILE ==========");

    console.log(selectedFiles);

    // Bounded processing observation
    await page.waitForTimeout(1500);

    const previewEnabled = await previewButton.isEnabled();

    console.log("Preview enabled after upload:", previewEnabled);

    // 6. Capture evidence before Preview
    await page.screenshot({
      path: test.info().outputPath(`${scenario.id}-before-preview.png`),
      fullPage: true,
    });

    // 7. Attempt Preview if available
    if (previewEnabled) {
      console.log("Attempting workbook preview...");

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
          { timeout: 15000 },
        ),

        previewButton.click(),
      ]);

      // Wait until the response has been captured
      await expect.poll(() => previewResponses.length).toBeGreaterThan(0);

      console.log("\n========== PREVIEW API RESPONSE ==========");

      console.log("Status:", previewResponse.status());

      console.log(JSON.stringify(previewResponses, null, 2));

      // Server errors are not successful validation results
      expect(previewResponse.status()).toBeLessThan(500);

      // Bounded observation of the resulting UI
      await page.waitForTimeout(1000);
    } else {
      console.log("Preview prevented after file upload");
    }

    // 8. Inspect application validation feedback
    const validationMessages = await page
      .locator(
        '[role="alert"], [data-error], .text-red-500, .text-destructive, [data-sonner-toast]',
      )
      .allTextContents();

    const visibleDialogs = page.getByRole("dialog");

    const dialogSnapshots: string[] = [];

    for (let index = 0; index < (await visibleDialogs.count()); index++) {
      const currentDialog = visibleDialogs.nth(index);

      if (await currentDialog.isVisible()) {
        dialogSnapshots.push(await currentDialog.ariaSnapshot());
      }
    }

    console.log("\n========== VALIDATION MESSAGES ==========");

    console.log(validationMessages);

    console.log("\n========== DIALOG SNAPSHOTS ==========");

    console.log(dialogSnapshots.join("\n"));

    // 9. Inspect available buttons after Preview
    const buttons = visibleDialogs.getByRole("button");

    const buttonDetails = await buttons.evaluateAll((elements) =>
      elements.map((element) => ({
        text: element.textContent?.trim(),
        ariaLabel: element.getAttribute("aria-label"),
        disabled:
          element.hasAttribute("disabled") ||
          element.getAttribute("aria-disabled") === "true",
      })),
    );

    console.log("\n========== AVAILABLE BUTTONS ==========");

    console.table(buttonDetails);

    // 10. Inspect any preview tables
    const tables = visibleDialogs.getByRole("table");

    console.log("\n========== PREVIEW TABLES ==========");

    console.log("Table count:", await tables.count());

    for (let index = 0; index < (await tables.count()); index++) {
      console.log(await tables.nth(index).innerText());
    }

    // 11. Inspect possible final creation controls
    const creationButtons = visibleDialogs.getByRole("button", {
      name: /^(create|import|confirm|submit)(\s|$)/i,
    });

    const enabledCreationButtons: string[] = [];

    for (let index = 0; index < (await creationButtons.count()); index++) {
      const button = creationButtons.nth(index);

      if ((await button.isVisible()) && (await button.isEnabled())) {
        enabledCreationButtons.push(await button.innerText());
      }
    }

    console.log("Enabled possible creation buttons:", enabledCreationButtons);

    // 12. Capture final evidence
    await page.screenshot({
      path: test.info().outputPath(`${scenario.id}-validation-result.png`),
      fullPage: true,
    });

    // 13. Print execution summary
    console.log("\n========== FINAL SUMMARY ==========");

    console.table([
      {
        testId: scenario.id,
        assetKind: scenario.kind,
        dataRows: rows.length,
        missingColumns: scenario.omitHeaders?.join(", ") ?? "(none)",
        previewEnabledAfterUpload: previewEnabled,
        validationMessagesCaptured: validationMessages.filter(Boolean).length,
        enabledPossibleCreationButtons:
          enabledCreationButtons.join(", ") || "(none)",
        blockedWriteCount: blockedWrites.length,
      },
    ]);

    console.log("Blocked writes:", blockedWrites);

    // 14. Attach diagnostic results
    await test.info().attach(`${scenario.id}-validation-inspection`, {
      body: JSON.stringify(
        {
          scenario,
          previewEnabled,
          validationMessages,
          dialogSnapshots,
          buttonDetails,
          enabledCreationButtons,
          blockedWrites,
        },
        null,
        2,
      ),
      contentType: "application/json",
    });

    // 15. Invalid workbooks should not expose an
    // enabled final creation action.
    expect
      .soft(
        enabledCreationButtons,
        "Invalid workbook should not enable asset creation",
      )
      .toHaveLength(0);

    console.log("\n========== PREVIEW REQUESTS ==========");

    console.log(JSON.stringify(previewRequests, null, 2));

    console.log("\n========== PREVIEW RESPONSES ==========");

    console.log(JSON.stringify(previewResponses, null, 2));

    if (scenario.emptyWorkbook) {
      expect(previewButton).toBeDisabled();

      expect(previewRequests).toHaveLength(0);
    } else {
      expect(previewRequests).toHaveLength(1);

      expect(previewResponses).toHaveLength(1);
    }

    expect(
      blockedWrites,
      "No actual creation or other write requests allowed",
    ).toHaveLength(0);

    // Automatic browser context cleanup.

    console.log(`\n${scenario.id} execution: COMPLETED`);
  });
}
