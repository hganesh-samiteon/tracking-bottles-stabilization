import { test, expect } from "@playwright/test";
import { openAddAssetForm, selectCylinderDropdown} from "../../../../helpers/cylinder-form.helper";

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Single Cylinder
 * Objective: Verify verify Asset Template back navigation and state preservation using the explicit actions and assertions in this test.
 * Steps: Follow the verify Asset Template back navigation and state preservation flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - verify Asset Template back navigation and state preservation", async ({
  page,
}) => {
  // 1. Block write requests
  const blockedWrites: {
    endpoint: string;
    method: string;
  }[] = [];

  await page.context().route("**/*", async (route) => {
    const request = route.request();
    const method = request.method();

    if (["GET", "HEAD", "OPTIONS"].includes(method)) {
      await route.continue();
      return;
    }

    blockedWrites.push({
      endpoint: new URL(request.url()).pathname,
      method,
    });

    await route.abort("blockedbyclient");
  });

  // 2. Open Single Cylinder form
  await openAddAssetForm(page);

  const dialog = page.getByRole("dialog");

  await dialog
    .getByRole("radio", {
      name: "Single Cylinder",
      exact: true,
    })
    .check();

  console.log("\n========== SC-AT-05A ==========");

  // 3. Prepare test data
  const timestamp = Date.now();

  const cylinderData = {
    serialNumber: `AUTO-SN-${timestamp}`,
    barcodeNumber: `BC${timestamp}`,
    description: "Template navigation automation test",
    branch: "",
  };

  const templateName = `AUTO-TEMPLATE-${timestamp}`;

  const textboxes = dialog.getByRole("textbox");

  await expect(textboxes).toHaveCount(7);

  await textboxes.nth(0).fill(cylinderData.serialNumber);

  await textboxes.nth(1).fill(cylinderData.barcodeNumber);

  await textboxes.nth(6).fill(cylinderData.description);

  cylinderData.branch = await selectCylinderDropdown(
    page,
    "Select branch",
    "Branch",
  );

  console.log("\n========== ORIGINAL CYLINDER DATA ==========");

  console.table(cylinderData);

  const originalUrl = page.url();

  // 4. Open Create Asset Template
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

  await expect(page.getByRole("dialog")).toHaveCount(1);

  await expect(
    templateDialog.getByRole("heading", {
      name: "Create Asset Template",
      exact: true,
    }),
  ).toBeVisible();

  expect(page.url()).toBe(originalUrl);

  // 5. Verify template form initial state
  const templateDropdowns = templateDialog.getByRole("combobox");

  await expect(templateDropdowns).toHaveCount(5);

  const productDropdown = templateDropdowns.nth(1);

  await expect(productDropdown).toBeDisabled();

  await expect(productDropdown).toHaveText(/Select cylinder type first/i);

  const templateNameInput = templateDialog.getByPlaceholder(
    "e.g. Argon 252cf — Luxfer CGA580",
  );

  await expect(templateNameInput).toBeEditable();

  await expect(templateNameInput).toHaveValue("");

  // 6. Enter temporary template name
  await templateNameInput.fill(templateName);

  await expect(templateNameInput).toHaveValue(templateName);

  console.log("Temporary template name:", templateName);

  await page.screenshot({
    path: test.info().outputPath("SC-AT-05A-template-before-back.png"),
    fullPage: true,
  });

  // 7. Return to Create Cylinder
  const backButton = templateDialog.getByRole("button", {
    name: "Back to create asset",
    exact: true,
  });

  await expect(backButton).toBeVisible();
  await expect(backButton).toBeEnabled();

  await backButton.click();

  const cylinderDialog = page.getByRole("dialog", {
    name: "Create Cylinder",
    exact: true,
  });

  await expect(cylinderDialog).toBeVisible();

  await expect(templateDialog).not.toBeVisible();

  await expect(page.getByRole("dialog")).toHaveCount(1);

  expect(page.url()).toBe(originalUrl);

  await expect(
    cylinderDialog.getByRole("radio", {
      name: "Single Cylinder",
      exact: true,
    }),
  ).toBeChecked();

  console.log("Back navigation: PASSED");

  // 8. Verify original cylinder data
  const restoredTextboxes = cylinderDialog.getByRole("textbox");

  await expect(restoredTextboxes).toHaveCount(7);

  const restoredDropdowns = cylinderDialog.getByRole("combobox");

  await expect(restoredDropdowns).toHaveCount(7);

  const results = [];

  const textFieldCases = [
    {
      field: "Serial Number",
      index: 0,
      expected: cylinderData.serialNumber,
    },
    {
      field: "Barcode Number",
      index: 1,
      expected: cylinderData.barcodeNumber,
    },
    {
      field: "Description",
      index: 6,
      expected: cylinderData.description,
    },
  ];

  for (const item of textFieldCases) {
    const input = restoredTextboxes.nth(item.index);

    await expect
      .soft(input, `${item.field} should be preserved`)
      .toHaveValue(item.expected);

    const actual = await input.inputValue();

    results.push({
      field: item.field,
      expected: item.expected,
      actual,
      status: actual === item.expected ? "PASS" : "FAIL",
    });
  }

  // 9. Verify Branch preservation
  const actualBranch = (await restoredDropdowns.nth(1).innerText())
    .replace(/▼/g, "")
    .trim();

  expect
    .soft(actualBranch, "Branch should be preserved")
    .toBe(cylinderData.branch);

  results.push({
    field: "Branch",
    expected: cylinderData.branch,
    actual: actualBranch,
    status: actualBranch === cylinderData.branch ? "PASS" : "FAIL",
  });

  console.log("\n========== CYLINDER STATE PRESERVATION ==========");

  console.table(results);

  await page.screenshot({
    path: test.info().outputPath("SC-AT-05A-cylinder-after-back.png"),
    fullPage: true,
  });

  // 10. Reopen template creation form
  await cylinderDialog
    .getByRole("button", {
      name: "Create asset template",
      exact: true,
    })
    .click();

  await expect(templateDialog).toBeVisible();

  const reopenedName = await templateNameInput.inputValue();

  console.log("\n========== TEMPLATE REOPEN STATE ==========");

  console.table([
    {
      previousName: templateName,
      currentName: reopenedName,
      nameReset: reopenedName === "",
      nameRetained: reopenedName === templateName,
    },
  ]);

  // 11. Return to Cylinder form again
  await templateDialog
    .getByRole("button", {
      name: "Back to create asset",
      exact: true,
    })
    .click();

  await expect(cylinderDialog).toBeVisible();

  // 12. Cancel without saving
  await cylinderDialog
    .getByRole("button", {
      name: "Cancel",
      exact: true,
    })
    .click();

  await expect(cylinderDialog).not.toBeVisible();

  // 13. Verify no creation attempts
  const creationAttempts = blockedWrites.filter(
    (request) =>
      request.method === "POST" &&
      /\/api\/proxy\/(assets|asset-batch-configs)\/?$/.test(request.endpoint),
  );

  expect.soft(creationAttempts).toHaveLength(0);

  // 14. Print final summary
  console.log("\n========== TEMPLATE NAVIGATION SUMMARY ==========");

  console.table([
    {
      testId: "SC-AT-05A",
      backNavigation: "PASS",
      fieldsChecked: results.length,
      preserved: results.filter((item) => item.status === "PASS").length,
      notPreserved: results.filter((item) => item.status === "FAIL").length,
      templateNameReset: reopenedName === "",
      creationAttempts: creationAttempts.length,
    },
  ]);

  console.log("\n========== BLOCKED WRITE REQUESTS ==========");

  console.table(blockedWrites);

  console.log("\nSC-AT-05A investigation: COMPLETED");
});
