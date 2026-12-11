import { test, expect } from "@playwright/test";

import { openBulkUploadForm } from "../../../helpers/bulk-upload.helper";

test.use({
  serviceWorkers: "block",
});

const scenarios = [
  {
    id: "BU-FF-01",
    name: "Unsupported TXT file",
    fileName: "invalid-assets.txt",
    mimeType: "text/plain",
    content: "Invalid asset upload file",
  },
  {
    id: "BU-FF-02",
    name: "Unsupported CSV file",
    fileName: "invalid-assets.csv",
    mimeType: "text/csv",
    content: "Serial Number,Barcode\nSN001,BC001",
  },
  {
    id: "BU-FF-03",
    name: "Unsupported PDF file",
    fileName: "invalid-assets.pdf",
    mimeType: "application/pdf",
    content: "%PDF-1.4\n%%EOF",
  },
  {
    id: "BU-FF-04",
    name: "Unsupported JSON file",
    fileName: "invalid-assets.json",
    mimeType: "application/json",
    content: '{"serialNumber":"SN001"}',
  },
];

for (const scenario of scenarios) {
  test(`Admin - ${scenario.id} - ${scenario.name}`, async ({ page }) => {
    const blockedWrites: string[] = [];

    // Prevent all write requests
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

    const { dialog, fileInput, previewButton } = await openBulkUploadForm(page);

    console.log(`\n========== ${scenario.id} ==========`);

    await expect(previewButton).toBeDisabled();

    await expect(fileInput).toHaveAttribute("accept", ".xlsx,.xls");

    // Bypass native file chooser filtering
    await fileInput.setInputFiles({
      name: scenario.fileName,
      mimeType: scenario.mimeType,
      buffer: Buffer.from(scenario.content),
    });

    // Allow bounded processing/validation time
    await page.waitForTimeout(1500);

    const selectedFiles = await fileInput.evaluate(
      (element: HTMLInputElement) =>
        Array.from(element.files ?? []).map((file) => ({
          name: file.name,
          type: file.type,
          size: file.size,
        })),
    );

    const previewEnabled = await previewButton.isEnabled();

    const validationMessages = await dialog
      .locator('[role="alert"], [data-error], .text-red-500, .text-destructive')
      .allTextContents();

    const notifications = await page
      .locator('[data-sonner-toast], [role="alert"], [role="status"]')
      .allTextContents();

    console.log("\n========== SELECTED FILES ==========");

    console.log(selectedFiles);

    console.log("\n========== VALIDATION MESSAGES ==========");

    console.log(validationMessages);

    console.log("\n========== NOTIFICATIONS ==========");

    console.log(notifications);

    console.log("\n========== FORM AFTER UPLOAD ==========");

    console.log(await dialog.ariaSnapshot());

    console.log("\n========== FILE FORMAT SUMMARY ==========");

    console.table([
      {
        testId: scenario.id,
        fileName: scenario.fileName,
        mimeType: scenario.mimeType,
        selectedFileCount: selectedFiles.length,
        previewEnabled,
        previewPrevented: !previewEnabled,
        blockedWriteCount: blockedWrites.length,
      },
    ]);

    await page.screenshot({
      path: test.info().outputPath(`${scenario.id}-unsupported-file.png`),
      fullPage: true,
    });

    // Unsupported files should not proceed to preview
    await expect
      .soft(previewButton, "Unsupported file should not enable Preview")
      .toBeDisabled();

    expect(blockedWrites).toHaveLength(0);

    console.log("Blocked writes:", blockedWrites);

    console.log(`\n${scenario.id} execution: COMPLETED`);
  });
}
