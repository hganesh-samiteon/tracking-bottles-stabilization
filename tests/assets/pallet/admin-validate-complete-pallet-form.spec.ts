import { test, expect } from "@playwright/test";

import { fillPalletForm } from "../../../helpers/pallet-form.helper";

test.use({
  serviceWorkers: "block",
});

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Pallet
 * Objective: Verify validate complete Pallet form population using the explicit actions and assertions in this test.
 * Steps: Follow the validate complete Pallet form population flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - validate complete Pallet form population", async ({ page }) => {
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

  console.log("\n========== PL-08 ==========");

  // 2. Populate the complete Pallet form
  const {
    dialog,
    palletData,
    serialNumber,
    barcodeNumber,
    ownership,
    description,
  } = await fillPalletForm(page);

  console.log("\n========== EXPECTED PALLET DATA ==========");

  console.table(palletData);

  // 3. Verify Pallet creation mode
  await expect(
    dialog.getByRole("radio", {
      name: "Pallet",
      exact: true,
    }),
  ).toBeChecked();

  // 4. Validate textbox fields
  const textboxCases = [
    {
      field: "Serial Number",
      locator: serialNumber,
      expected: palletData.serialNumber,
    },
    {
      field: "Barcode Number",
      locator: barcodeNumber,
      expected: palletData.barcodeNumber,
    },
    {
      field: "Ownership",
      locator: ownership,
      expected: palletData.ownership,
    },
    {
      field: "Description",
      locator: description,
      expected: palletData.description,
    },
  ];

  const results: {
    field: string;
    expected: string;
    actual: string;
    status: string;
  }[] = [];

  for (const item of textboxCases) {
    await expect
      .soft(item.locator, `${item.field} value`)
      .toHaveValue(item.expected);

    const actual = await item.locator.inputValue();

    results.push({
      field: item.field,
      expected: item.expected,
      actual,
      status: actual === item.expected ? "PASS" : "FAIL",
    });
  }

  // 5. Validate dropdown selections
  const dropdowns = dialog.getByRole("combobox");

  await expect(dropdowns).toHaveCount(4);

  const dropdownCases = [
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

  for (const item of dropdownCases) {
    expect(item.expected).not.toBe("");

    const dropdown = dropdowns.nth(item.index);

    const escapedValue = item.expected.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    await expect
      .soft(dropdown, `${item.field} selection`)
      .toHaveText(new RegExp(`^\\s*${escapedValue}\\s*▼?\\s*$`));

    const actual = (await dropdown.innerText()).replace(/▼/g, "").trim();

    results.push({
      field: item.field,
      expected: item.expected,
      actual,
      status: actual === item.expected ? "PASS" : "FAIL",
    });
  }

  // 6. Validate identifier constraints
  await expect(serialNumber).toBeEditable();

  await expect(barcodeNumber).toBeEditable();

  await expect(barcodeNumber).toHaveAttribute("maxlength", "15");

  expect((await barcodeNumber.inputValue()).length).toBeLessThanOrEqual(15);

  // 7. Verify Ownership remains protected
  await expect(ownership).toHaveValue("Company");

  await expect(ownership).not.toBeEditable();

  // 8. Verify Pallet-specific form structure
  await expect(dialog.getByRole("textbox")).toHaveCount(4);

  await expect(dialog.getByRole("checkbox")).toHaveCount(0);

  await expect(dialog.getByPlaceholder("MM/DD/YYYY")).toHaveCount(0);

  // 9. Verify Create Pallet button
  const createButton = dialog.getByRole("button", {
    name: "Create Pallet",
    exact: true,
  });

  await expect(createButton).toBeVisible();

  await expect(createButton).toBeEnabled();

  // 10. Print field comparison results
  console.log("\n========== PALLET FIELD VALIDATION ==========");

  console.table(results);

  // 11. Inspect final accessibility snapshot
  console.log("\n========== COMPLETED PALLET FORM ==========");

  console.log(await dialog.ariaSnapshot());

  // 12. Print final summary
  console.log("\n========== PL-08 FINAL SUMMARY ==========");

  console.table([
    {
      fieldsChecked: results.length,
      passed: results.filter((item) => item.status === "PASS").length,
      failed: results.filter((item) => item.status === "FAIL").length,
      ownershipEditable: await ownership.isEditable(),
      barcodeLength: (await barcodeNumber.inputValue()).length,
      createButtonEnabled: await createButton.isEnabled(),
    },
  ]);

  // 13. Capture evidence
  await page.screenshot({
    path: test.info().outputPath("PL-08-completed-pallet-form.png"),
    fullPage: true,
  });

  // 14. Cancel without submitting
  await dialog
    .getByRole("button", {
      name: "Cancel",
      exact: true,
    })
    .click();

  await expect(dialog).not.toBeVisible();

  // 15. Ensure no write requests occurred
  expect(blockedWrites).toHaveLength(0);

  console.log("Blocked writes:", blockedWrites);

  console.log("\nPL-08 execution: COMPLETED");
});
