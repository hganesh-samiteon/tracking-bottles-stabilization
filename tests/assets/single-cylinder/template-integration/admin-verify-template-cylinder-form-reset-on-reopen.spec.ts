import { test, expect } from "@playwright/test";

import {
  openAddAssetForm,
  selectCylinderDropdown,
  getCylinderIdentifierFields,
  validateCylinderTemplateFields,
  type CylinderAssetTemplate,
} from "../../../../helpers/cylinder-form.helper";

test.use({
  serviceWorkers: "block",
});

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Single Cylinder
 * Objective: Verify verify template Cylinder form reset after Cancel and reopening using the explicit actions and assertions in this test.
 * Steps: Follow the verify template Cylinder form reset after Cancel and reopening flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - verify template Cylinder form reset after Cancel and reopening", async ({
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

  // 2. Capture template API response
  const templateResponsePromise = page.waitForResponse((response) => {
    const url = new URL(response.url());

    return (
      url.pathname === "/api/proxy/asset-batch-configs" &&
      url.searchParams.get("isPallet") === "false" &&
      response.request().method() === "GET"
    );
  });

  // 3. Open Single Cylinder form
  const dialog = await openAddAssetForm(page);

  await dialog
    .getByRole("radio", {
      name: "Single Cylinder",
      exact: true,
    })
    .check();

  // 4. Retrieve active templates
  const response = await templateResponsePromise;

  expect(response.status()).toBe(200);

  const body = await response.json();

  expect(body.success).toBe(true);

  const templates: CylinderAssetTemplate[] = body.data.items;

  const activeTemplates = templates.filter(
    (template) => template.active && !template.isPallet,
  );

  expect(activeTemplates.length).toBeGreaterThan(0);

  const template = activeTemplates[0];

  console.log("\n========== SC-AT-07 ==========");

  console.log("Selected template:", template.name);

  // 5. Select Asset Template
  const dropdowns = dialog.getByRole("combobox");

  await expect(dropdowns).toHaveCount(7);

  await expect(dropdowns.nth(0)).toBeEnabled();

  await dropdowns.nth(0).click();

  await page
    .getByRole("option", {
      name: template.name,
      exact: true,
    })
    .click();

  await validateCylinderTemplateFields(page, template);

  expect(test.info().errors).toHaveLength(0);

  // 6. Enter manual values
  const timestamp = Date.now();

  const { serialNumber, barcodeNumber } =
    await getCylinderIdentifierFields(page);

  await serialNumber.fill(`AUTO-SN-${timestamp}`);

  await barcodeNumber.fill(`BC${timestamp}`);

  const selectedBranch = await selectCylinderDropdown(
    page,
    "Select branch",
    "Branch",
  );

  const description = dialog.getByRole("textbox").nth(6);

  await description.fill("Unsaved template form reset test");

  // Change Saleable state to verify reset
  const saleableCheckbox = dialog.getByRole("checkbox");

  await expect(saleableCheckbox).toHaveCount(1);

  await saleableCheckbox.uncheck();

  await expect(saleableCheckbox).not.toBeChecked();

  // 7. Verify populated state before cancelling
  await expect(serialNumber).toHaveValue(`AUTO-SN-${timestamp}`);

  await expect(barcodeNumber).toHaveValue(`BC${timestamp}`);

  await expect(description).toHaveValue("Unsaved template form reset test");

  console.log("\n========== FORM BEFORE CANCEL ==========");

  console.log("Template:", template.name);

  console.log("Branch:", selectedBranch);

  console.log(await dialog.ariaSnapshot());

  await page.screenshot({
    path: test.info().outputPath("SC-AT-07-before-cancel.png"),
    fullPage: true,
  });

  // 8. Cancel without saving
  await dialog
    .getByRole("button", {
      name: "Cancel",
      exact: true,
    })
    .click();

  await expect(dialog).not.toBeVisible();

  // 9. Reopen Add Asset without refreshing the page
  const addAssetButton = page.getByRole("button", {
    name: "Add Asset",
    exact: true,
  });

  await expect(addAssetButton).toBeEnabled();

  await addAssetButton.click();

  const reopenedDialog = page.getByRole("dialog");

  await expect(reopenedDialog).toBeVisible();

  await reopenedDialog
    .getByRole("radio", {
      name: "Single Cylinder",
      exact: true,
    })
    .check();

  // 10. Validate reset textbox fields
  const reopenedTextboxes = reopenedDialog.getByRole("textbox");

  await expect(reopenedTextboxes).toHaveCount(7);

  const textboxCases = [
    {
      field: "Serial Number",
      index: 0,
    },
    {
      field: "Barcode Number",
      index: 1,
    },
    {
      field: "Description",
      index: 6,
    },
  ];

  const results: {
    field: string;
    expected: string;
    actual: string;
    status: string;
  }[] = [];

  for (const item of textboxCases) {
    const input = reopenedTextboxes.nth(item.index);

    await expect.soft(input, item.field).toHaveValue("");

    const actual = await input.inputValue();

    results.push({
      field: item.field,
      expected: "(empty)",
      actual: actual || "(empty)",
      status: actual === "" ? "PASS" : "FAIL",
    });
  }

  // 11. Validate reset dropdown fields
  const reopenedDropdowns = reopenedDialog.getByRole("combobox");

  await expect(reopenedDropdowns).toHaveCount(7);

  const dropdownCases = [
    {
      field: "Asset Template",
      expected: "Select Asset Template",
    },
    {
      field: "Branch",
      expected: "Select branch",
    },
    {
      field: "Cylinder Type",
      expected: "Select cylinder type",
    },
    {
      field: "Product Code",
      expected: "Select cylinder type first",
    },
    {
      field: "Manufacturer",
      expected: "Select manufacturer",
    },
    {
      field: "Capacity",
      expected: "Select capacity",
    },
    {
      field: "Valve Size",
      expected: "Select valve size",
    },
  ];

  for (const [index, item] of dropdownCases.entries()) {
    const dropdown = reopenedDropdowns.nth(index);

    await expect
      .soft(dropdown, `${item.field} should be reset`)
      .toHaveText(new RegExp(`^\\s*${item.expected}\\s*▼?\\s*$`, "i"));

    const actual = (await dropdown.innerText()).replace(/▼/g, "").trim();

    results.push({
      field: item.field,
      expected: item.expected,
      actual,
      status:
        actual.toLowerCase() === item.expected.toLowerCase() ? "PASS" : "FAIL",
    });
  }

  // Verify Product Code dependency after form reset
  await expect
    .soft(
      reopenedDropdowns.nth(3),
      "Product Code must remain disabled until Cylinder Type is selected",
    )
    .toBeDisabled();

  console.log("Product Code dependency after reset: VERIFIED");

  // 12. Validate reset date fields
  const reopenedDates = reopenedDialog.getByPlaceholder("MM/DD/YYYY");

  await expect(reopenedDates).toHaveCount(3);

  const dateNames = ["Manufacture Date", "Latest Test Date", "Retest Due Date"];

  for (const [index, field] of dateNames.entries()) {
    const input = reopenedDates.nth(index);

    await expect.soft(input, field).toHaveValue("");

    const actual = await input.inputValue();

    results.push({
      field,
      expected: "(empty)",
      actual: actual || "(empty)",
      status: actual === "" ? "PASS" : "FAIL",
    });
  }

  // 13. Verify default ownership
  const ownership = reopenedDialog.locator("input[readonly]");

  await expect.soft(ownership).toHaveValue("Company");

  await expect.soft(ownership).not.toBeEditable();

  const actualOwnership = await ownership.inputValue();

  results.push({
    field: "Ownership",
    expected: "Company",
    actual: actualOwnership,
    status: actualOwnership === "Company" ? "PASS" : "FAIL",
  });

  // 14. Verify Saleable default state
  const reopenedSaleable = reopenedDialog.getByRole("checkbox");

  await expect(reopenedSaleable).toHaveCount(1);

  await expect.soft(reopenedSaleable).toBeChecked();

  const actualSaleable = await reopenedSaleable.isChecked();

  results.push({
    field: "Saleable Cylinder",
    expected: "Checked",
    actual: actualSaleable ? "Checked" : "Unchecked",
    status: actualSaleable ? "PASS" : "FAIL",
  });

  // 15. Print reset validation results
  console.log("\n========== FORM RESET SUMMARY ==========");

  console.table(results);

  console.table([
    {
      fieldsChecked: results.length,
      passed: results.filter((item) => item.status === "PASS").length,
      failed: results.filter((item) => item.status === "FAIL").length,
    },
  ]);

  // 16. Capture reset evidence
  await page.screenshot({
    path: test.info().outputPath("SC-AT-07-after-reopening.png"),
    fullPage: true,
  });

  // 17. Close without saving
  await reopenedDialog
    .getByRole("button", {
      name: "Cancel",
      exact: true,
    })
    .click();

  await expect(reopenedDialog).not.toBeVisible();

  // 18. Verify no creation request was triggered
  const creationRequests = blockedWrites.filter(
    (request) => request === "POST /api/proxy/assets",
  );

  expect(creationRequests).toHaveLength(0);

  console.log("Blocked write requests:", blockedWrites);

  console.log("\nSC-AT-07 execution: COMPLETED");
});
