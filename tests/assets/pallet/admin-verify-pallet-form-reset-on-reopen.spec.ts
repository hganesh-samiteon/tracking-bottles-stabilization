import { test, expect } from "@playwright/test";

import { fillPalletForm } from "../../../helpers/pallet-form.helper";

test.use({
  serviceWorkers: "block",
});

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Pallet
 * Objective: Verify verify Pallet form reset after Cancel and reopen using the explicit actions and assertions in this test.
 * Steps: Follow the verify Pallet form reset after Cancel and reopen flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - verify Pallet form reset after Cancel and reopen", async ({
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

  console.log("\n========== PL-11 ==========");

  // 2. Populate complete Pallet form
  const { dialog, palletData } = await fillPalletForm(page);

  console.log("\n========== ORIGINAL PALLET DATA ==========");

  console.table(palletData);

  const originalTextboxes = dialog.getByRole("textbox");

  const originalDropdowns = dialog.getByRole("combobox");

  // Verify populated fields before cancelling
  await expect(originalTextboxes.nth(0)).toHaveValue(palletData.serialNumber);

  await expect(originalTextboxes.nth(1)).toHaveValue(palletData.barcodeNumber);

  await expect(originalTextboxes.nth(2)).toHaveValue("Company");

  await expect(originalTextboxes.nth(3)).toHaveValue(palletData.description);

  const originalSelections = [
    palletData.branch,
    palletData.assetType,
    palletData.manufacturer,
  ];

  for (const [index, expected] of originalSelections.entries()) {
    expect(expected).not.toBe("");

    const actual = (await originalDropdowns.nth(index + 1).innerText())
      .replace(/▼/g, "")
      .trim();

    expect(actual).toBe(expected);
  }

  console.log("PL-RS-01: Complete form population PASSED");

  await page.screenshot({
    path: test.info().outputPath("PL-11-before-cancel.png"),
    fullPage: true,
  });

  // 3. Cancel without saving
  const palletDialog = page.getByRole("dialog", {
    name: "Create Pallet",
    exact: true,
  });

  await palletDialog
    .getByRole("button", {
      name: "Cancel",
      exact: true,
    })
    .click();

  await expect(page.getByRole("dialog")).not.toBeVisible();

  expect(blockedWrites).toHaveLength(0);

  console.log("PL-RS-02: Cancel without saving PASSED");

  // 4. Reopen Add Asset without reloading the page
  const addAssetButton = page.getByRole("button", {
    name: "Add Asset",
    exact: true,
  });

  await expect(addAssetButton).toBeVisible();
  await expect(addAssetButton).toBeEnabled();

  await addAssetButton.click();

  const reopenedDialog = page.getByRole("dialog");

  await expect(reopenedDialog).toBeVisible();

  await reopenedDialog
    .getByRole("radio", {
      name: "Pallet",
      exact: true,
    })
    .check();

  await expect(palletDialog).toBeVisible();

  console.log("PL-RS-03: Reopen without page reload PASSED");

  // 5. Locate reopened form fields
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

  // 6. Verify textbox reset
  const textboxChecks = [
    {
      field: "Serial Number",
      index: 0,
      expected: "",
    },
    {
      field: "Barcode Number",
      index: 1,
      expected: "",
    },
    {
      field: "Ownership",
      index: 2,
      expected: "Company",
    },
    {
      field: "Description",
      index: 3,
      expected: "",
    },
  ];

  for (const item of textboxChecks) {
    const locator = textboxes.nth(item.index);

    await expect
      .soft(locator, `${item.field} must reset correctly`)
      .toHaveValue(item.expected);

    const actual = await locator.inputValue();

    results.push({
      field: item.field,
      expected: item.expected || "(empty)",
      actual: actual || "(empty)",
      status: actual === item.expected ? "PASS" : "FAIL",
    });
  }

  // 7. Verify mandatory dropdown reset
  const dropdownChecks = [
    {
      field: "Branch",
      index: 1,
      expected: "Select branch",
    },
    {
      field: "Asset Type",
      index: 2,
      expected: "Select asset type",
    },
    {
      field: "Manufacturer",
      index: 3,
      expected: "Select manufacturer",
    },
  ];

  for (const item of dropdownChecks) {
    const locator = dropdowns.nth(item.index);

    await expect
      .soft(locator, `${item.field} must reset correctly`)
      .toHaveText(new RegExp(`^\\s*${item.expected}\\s*▼?\\s*$`, "i"));

    const actual = (await locator.innerText()).replace(/▼/g, "").trim();

    results.push({
      field: item.field,
      expected: item.expected,
      actual,
      status: actual === item.expected ? "PASS" : "FAIL",
    });
  }

  // 8. Verify Asset Template initial state
  const templateDropdown = dropdowns.nth(0);

  await expect(templateDropdown).not.toContainText(/loading/i, {
    timeout: 15000,
  });

  // Accommodate future availability of Pallet templates
  const templateEnabled = await templateDropdown.isEnabled();

  const expectedTemplateState = templateEnabled
    ? "Select Asset Template"
    : "No templates found";

  await expect
    .soft(templateDropdown, "Asset Template must have its initial state")
    .toHaveText(new RegExp(`^\\s*${expectedTemplateState}\\s*▼?\\s*$`, "i"));

  const actualTemplateState = (await templateDropdown.innerText())
    .replace(/▼/g, "")
    .trim();

  results.push({
    field: "Asset Template",
    expected: expectedTemplateState,
    actual: actualTemplateState,
    status:
      actualTemplateState.toLowerCase() === expectedTemplateState.toLowerCase()
        ? "PASS"
        : "FAIL",
  });

  // 9. Verify Ownership protection
  await expect(textboxes.nth(2)).not.toBeEditable();

  // 10. Verify Pallet-specific form structure
  await expect(palletDialog.getByRole("checkbox")).toHaveCount(0);

  await expect(palletDialog.getByPlaceholder("MM/DD/YYYY")).toHaveCount(0);

  await expect(textboxes.nth(1)).toHaveAttribute("maxlength", "15");

  // 11. Print reset comparison
  console.log("\n========== PALLET FORM RESET RESULTS ==========");

  console.table(results);

  console.log("\n========== REOPENED PALLET FORM ==========");

  console.log(await palletDialog.ariaSnapshot());

  // 12. Capture evidence
  await page.screenshot({
    path: test.info().outputPath("PL-11-after-reopen.png"),
    fullPage: true,
  });

  // 13. Verify no write requests occurred
  expect(blockedWrites).toHaveLength(0);

  // 14. Print final summary
  console.log("\n========== PL-11 FINAL SUMMARY ==========");

  console.table([
    {
      fieldsChecked: results.length,
      fieldsReset: results.filter((item) => item.status === "PASS").length,
      failed: results.filter((item) => item.status === "FAIL").length,
      ownershipEditable: await textboxes.nth(2).isEditable(),
      blockedWriteCount: blockedWrites.length,
    },
  ]);

  console.log("Blocked writes:", blockedWrites);

  // Playwright automatically handles browser context cleanup.

  console.log("\nPL-11 execution: COMPLETED");
});
