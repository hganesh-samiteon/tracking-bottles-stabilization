import { test, expect } from "@playwright/test";

import { openAddAssetForm } from "../../../helpers/cylinder-form.helper";

test.use({
  serviceWorkers: "block",
});

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Asset Bulk Upload
 * Objective: Verify inspect Bulk Upload initial form using the explicit actions and assertions in this test.
 * Steps: Follow the inspect Bulk Upload initial form flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Allow only the narrowly scoped Bulk Upload preview request; persistent upload and unrelated writes remain blocked.
 */
test("Admin - inspect Bulk Upload initial form", async ({ page }) => {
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

  // 2. Open Add Asset form
  const dialog = await openAddAssetForm(page);

  console.log("\n========== BU-01 ==========");

  // 3. Verify default Bulk Upload mode
  const bulkUploadRadio = dialog.getByRole("radio", {
    name: "Bulk Upload",
    exact: true,
  });

  await expect(bulkUploadRadio).toBeVisible();

  await expect(bulkUploadRadio).toBeChecked();

  await expect(
    dialog.getByRole("radio", {
      name: "Single Cylinder",
      exact: true,
    }),
  ).not.toBeChecked();

  await expect(
    dialog.getByRole("radio", {
      name: "Pallet",
      exact: true,
    }),
  ).not.toBeChecked();

  console.log("Default Bulk Upload mode: PASSED");

  // 4. Inspect form headings
  console.log("\n========== BULK UPLOAD HEADINGS ==========");

  console.log(await dialog.getByRole("heading").allTextContents());

  // 5. Inspect file input configuration
  const fileInputs = dialog.locator('input[type="file"]');

  await expect(fileInputs).toHaveCount(1);

  const fileInputDetails = await fileInputs.evaluateAll((elements) =>
    elements.map((element, index) => {
      const input = element as HTMLInputElement;

      return {
        index,
        accept: input.accept,
        multiple: input.multiple,
        disabled: input.disabled,
        required: input.required,
        filesSelected: input.files?.length ?? 0,
      };
    }),
  );

  console.log("\n========== FILE INPUT CONFIGURATION ==========");

  console.table(fileInputDetails);

  expect(fileInputDetails[0].filesSelected).toBe(0);

  // 6. Inspect available buttons
  const buttons = dialog.getByRole("button");

  const buttonDetails = await buttons.evaluateAll((elements) =>
    elements.map((element, index) => ({
      index,
      text: element.textContent?.trim(),
      ariaLabel: element.getAttribute("aria-label"),
      title: element.getAttribute("title"),
      disabled:
        element.hasAttribute("disabled") ||
        element.getAttribute("aria-disabled") === "true",
    })),
  );

  console.log("\n========== BULK UPLOAD BUTTONS ==========");

  console.table(buttonDetails);

  // 7. Inspect download links
  const links = dialog.getByRole("link");

  const linkDetails = await links.evaluateAll((elements) =>
    elements.map((element, index) => ({
      index,
      text: element.textContent?.trim(),
      href: element.getAttribute("href"),
      download: element.getAttribute("download"),
    })),
  );

  console.log("\n========== TEMPLATE DOWNLOAD LINKS ==========");

  console.table(linkDetails);

  // 8. Inspect additional controls
  console.log("\n========== ADDITIONAL FORM CONTROLS ==========");

  console.table({
    textboxes: await dialog.getByRole("textbox").count(),
    dropdowns: await dialog.getByRole("combobox").count(),
    checkboxes: await dialog.getByRole("checkbox").count(),
    fileInputs: await fileInputs.count(),
    buttons: await buttons.count(),
    links: await links.count(),
  });

  // 9. Inspect upload instructions and validation rules
  console.log("\n========== BULK UPLOAD FORM TEXT ==========");

  console.log(await dialog.innerText());

  // 10. Capture accessibility snapshot
  console.log("\n========== BULK UPLOAD FORM SNAPSHOT ==========");

  console.log(await dialog.ariaSnapshot());

  // 11. Inspect Preview button
  const previewButton = dialog.getByRole("button", {
    name: /preview/i,
  });

  await expect(previewButton).toHaveCount(1);

  await expect(previewButton).toBeDisabled();

  console.log("Preview disabled without file: PASSED");

  // 12. Print final summary
  console.log("\n========== BU-01 FINAL SUMMARY ==========");

  console.table([
    {
      bulkUploadSelected: await bulkUploadRadio.isChecked(),
      fileInputs: await fileInputs.count(),
      acceptedFileTypes: fileInputDetails[0].accept,
      multipleFilesAllowed: fileInputDetails[0].multiple,
      filesSelected: fileInputDetails[0].filesSelected,
      previewEnabled: await previewButton.isEnabled(),
      blockedWriteCount: blockedWrites.length,
    },
  ]);

  // 13. Capture evidence
  await page.screenshot({
    path: test.info().outputPath("BU-01-initial-bulk-upload-form.png"),
    fullPage: true,
  });

  await test.info().attach("BU-01-form-inspection", {
    body: JSON.stringify(
      {
        fileInputDetails,
        buttonDetails,
        linkDetails,
        formText: await dialog.innerText(),
      },
      null,
      2,
    ),
    contentType: "application/json",
  });

  // 14. Verify no write requests
  expect(blockedWrites).toHaveLength(0);

  console.log("Blocked writes:", blockedWrites);

  // Automatic browser context cleanup

  console.log("\nBU-01 execution: COMPLETED");
});
