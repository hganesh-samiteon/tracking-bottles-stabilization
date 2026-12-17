import { test, expect } from "@playwright/test";

import { fillPalletForm } from "../../../../helpers/pallet-form.helper";

import { selectCylinderDropdown } from "../../../../helpers/cylinder-form.helper";

test.use({
  serviceWorkers: "block",
});

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Pallet
 * Objective: Verify verify Pallet Template back navigation and state preservation using the explicit actions and assertions in this test.
 * Steps: Follow the verify Pallet Template back navigation and state preservation flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - verify Pallet Template back navigation and state preservation", async ({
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

  console.log("\n========== PL-AT-06 ==========");

  // 2. Populate original Pallet form
  const { dialog, palletData } = await fillPalletForm(page);

  console.log("\n========== ORIGINAL PALLET DATA ==========");
  console.table(palletData);

  console.log("PL-AT-06A: Pallet form populated");

  await page.screenshot({
    path: test.info().outputPath("PL-AT-06-original-pallet-form.png"),
    fullPage: true,
  });

  // 3. Navigate to Template creation
  await dialog
    .getByRole("button", {
      name: "Create asset template",
      exact: true,
    })
    .click();

  const templateDialog = page.getByRole("dialog", {
    name: "Create Asset Template",
    exact: true,
  });

  await expect(templateDialog).toBeVisible();

  await expect(
    templateDialog.getByRole("radio", {
      name: "Pallet",
      exact: true,
    }),
  ).toBeChecked();

  console.log("PL-AT-06B: Template navigation passed");

  // 4. Populate unsaved Template data
  const templateName = templateDialog.getByRole("textbox");

  await expect(templateName).toHaveCount(1);

  const unsavedTemplateName = `UNSAVED-PL-TEMPLATE-${Date.now()}`;

  await templateName.fill(unsavedTemplateName);
  await templateName.blur();

  await expect(templateName).toHaveValue(unsavedTemplateName);

  const templateAssetType = await selectCylinderDropdown(
    page,
    "Select asset type",
    "Template Asset Type",
  );

  const templateManufacturer = await selectCylinderDropdown(
    page,
    "Select manufacturer",
    "Template Manufacturer",
  );

  console.log("\n========== UNSAVED TEMPLATE DATA ==========");

  console.table({
    name: unsavedTemplateName,
    assetType: templateAssetType,
    manufacturer: templateManufacturer,
  });

  console.log("PL-AT-06C: Template form populated");

  await page.screenshot({
    path: test.info().outputPath("PL-AT-06-unsaved-template.png"),
    fullPage: true,
  });

  // 5. Navigate back without saving
  await templateDialog
    .getByRole("button", {
      name: "Back to create asset",
      exact: true,
    })
    .click();

  const palletDialog = page.getByRole("dialog", {
    name: "Create Pallet",
    exact: true,
  });

  await expect(templateDialog).not.toBeVisible();
  await expect(palletDialog).toBeVisible();

  await expect(
    palletDialog.getByRole("radio", {
      name: "Pallet",
      exact: true,
    }),
  ).toBeChecked();

  console.log("PL-AT-06D: Back navigation passed");

  // 6. Verify original Pallet data
  const textboxes = palletDialog.getByRole("textbox");
  const dropdowns = palletDialog.getByRole("combobox");

  await expect(textboxes).toHaveCount(4);
  await expect(dropdowns).toHaveCount(4);

  const results: {
    field: string;
    expected: string;
    actual: string;
    status: string;
  }[] = [];

  const textboxChecks = [
    {
      field: "Serial Number",
      index: 0,
      expected: palletData.serialNumber,
    },
    {
      field: "Barcode Number",
      index: 1,
      expected: palletData.barcodeNumber,
    },
    {
      field: "Ownership",
      index: 2,
      expected: palletData.ownership,
    },
    {
      field: "Description",
      index: 3,
      expected: palletData.description,
    },
  ];

  for (const item of textboxChecks) {
    const locator = textboxes.nth(item.index);

    await expect
      .soft(locator, `${item.field} must be preserved`)
      .toHaveValue(item.expected);

    const actual = await locator.inputValue();

    results.push({
      field: item.field,
      expected: item.expected,
      actual,
      status: actual === item.expected ? "PASS" : "FAIL",
    });
  }

  const dropdownChecks = [
    {
      field: "Branch",
      index: 1,
      expected: palletData.branch,
    },
    {
      field: "Asset Type",
      index: 2,
      expected: palletData.assetType,
    },
    {
      field: "Manufacturer",
      index: 3,
      expected: palletData.manufacturer,
    },
  ];

  for (const item of dropdownChecks) {
    const locator = dropdowns.nth(item.index);

    const escaped = item.expected.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    await expect
      .soft(locator, `${item.field} must be preserved`)
      .toHaveText(new RegExp(`^\\s*${escaped}\\s*▼?\\s*$`));

    const actual = (await locator.innerText()).replace(/▼/g, "").trim();

    results.push({
      field: item.field,
      expected: item.expected,
      actual,
      status: actual === item.expected ? "PASS" : "FAIL",
    });
  }

  await expect(textboxes.nth(2)).not.toBeEditable();

  console.log("\n========== PALLET STATE PRESERVATION ==========");

  console.table(results);

  await page.screenshot({
    path: test.info().outputPath("PL-AT-06-restored-pallet-form.png"),
    fullPage: true,
  });

  // 7. Reopen Template creation form
  await palletDialog
    .getByRole("button", {
      name: "Create asset template",
      exact: true,
    })
    .click();

  await expect(templateDialog).toBeVisible();

  const reopenedName = templateDialog.getByRole("textbox");

  const reopenedDropdowns = templateDialog.getByRole("combobox");

  await expect(reopenedName).toHaveCount(1);
  await expect(reopenedDropdowns).toHaveCount(2);

  // 8. Verify unsaved Template data is reset
  await expect
    .soft(reopenedName, "Unsaved Template Name must be cleared")
    .toHaveValue("");

  await expect
    .soft(reopenedDropdowns.nth(0), "Unsaved Asset Type must be reset")
    .toHaveText(/^Select asset type\s*▼?\s*$/i);

  await expect
    .soft(reopenedDropdowns.nth(1), "Unsaved Manufacturer must be reset")
    .toHaveText(/^Select manufacturer\s*▼?\s*$/i);

  const resetState = {
    templateName: await reopenedName.inputValue(),
    assetType: (await reopenedDropdowns.nth(0).innerText())
      .replace(/▼/g, "")
      .trim(),
    manufacturer: (await reopenedDropdowns.nth(1).innerText())
      .replace(/▼/g, "")
      .trim(),
  };

  console.log("\n========== REOPENED TEMPLATE STATE ==========");

  console.table(resetState);

  const templateReset =
    resetState.templateName === "" &&
    resetState.assetType === "Select asset type" &&
    resetState.manufacturer === "Select manufacturer";

  await page.screenshot({
    path: test.info().outputPath("PL-AT-06-reopened-template.png"),
    fullPage: true,
  });

  // 9. Verify no database write attempts
  expect(blockedWrites).toHaveLength(0);

  // 10. Print final summary
  console.log("\n========== PL-AT-06 FINAL SUMMARY ==========");

  console.table([
    {
      palletFieldsChecked: results.length,
      fieldsPreserved: results.filter((item) => item.status === "PASS").length,
      fieldsLost: results.filter((item) => item.status === "FAIL").length,
      templateReset,
      blockedWriteCount: blockedWrites.length,
    },
  ]);

  console.log("Blocked writes:", blockedWrites);

  // Playwright automatically closes the browser context.

  console.log("\nPL-AT-06 execution: COMPLETED");
});
