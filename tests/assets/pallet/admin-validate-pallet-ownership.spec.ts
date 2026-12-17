import { test, expect } from "@playwright/test";

import { openPalletForm } from "../../../helpers/pallet-form.helper";

import { selectCylinderDropdown } from "../../../helpers/cylinder-form.helper";

test.use({
  serviceWorkers: "block",
});

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Pallet
 * Objective: Verify validate Pallet Ownership field using the explicit actions and assertions in this test.
 * Steps: Follow the validate Pallet Ownership field flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - validate Pallet Ownership field", async ({ page }) => {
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

  // 2. Open Pallet form
  const dialog = await openPalletForm(page);

  const ownership = dialog.locator("input[readonly]");

  await expect(ownership).toHaveCount(1);

  console.log("\n========== PL-07 ==========");

  // PL-OW-01: Verify default ownership
  await expect(ownership).toBeVisible();

  await expect(ownership).toHaveValue("Company");

  console.log("PL-OW-01: Default ownership PASSED");

  // PL-OW-02: Verify read-only state
  await expect(ownership).not.toBeEditable();

  await expect(ownership).toHaveAttribute("readonly", /.*/);

  console.log("PL-OW-02: Read-only state PASSED");

  // Inspect native input properties
  const attributes = await ownership.evaluate((element: HTMLInputElement) => ({
    value: element.value,
    readOnly: element.readOnly,
    disabled: element.disabled,
    required: element.required,
    type: element.type,
  }));

  console.log("\n========== OWNERSHIP ATTRIBUTES ==========");

  console.table(attributes);

  // PL-OW-03: Attempt keyboard modification
  await ownership.focus();

  await ownership.press("ControlOrMeta+a");

  await ownership.press("Backspace");

  await expect(ownership).toHaveValue("Company");

  await ownership.pressSequentially("Customer");

  await expect(ownership).toHaveValue("Company");

  await ownership.blur();

  console.log("PL-OW-03: Keyboard modification prevented");

  // PL-OW-04: Populate remaining Pallet fields
  const timestamp = Date.now();

  const textboxes = dialog.getByRole("textbox");

  await expect(textboxes).toHaveCount(4);

  await textboxes.nth(0).fill(`AUTO-PL-${timestamp}`);

  await textboxes.nth(1).fill(`PL${timestamp}`);

  const branch = await selectCylinderDropdown(page, "Select branch", "Branch");

  await expect(ownership).toHaveValue("Company");

  const assetType = await selectCylinderDropdown(
    page,
    "Select asset type",
    "Asset Type",
  );

  await expect(ownership).toHaveValue("Company");

  const manufacturer = await selectCylinderDropdown(
    page,
    "Select manufacturer",
    "Manufacturer",
  );

  await textboxes.nth(3).fill("Pallet ownership validation test");

  await expect(ownership).toHaveValue("Company");

  await expect(ownership).not.toBeEditable();

  console.log("\n========== POPULATED FORM ==========");

  console.table({
    branch,
    assetType,
    manufacturer,
    ownership: await ownership.inputValue(),
  });

  console.log("PL-OW-04: Ownership retained after form population");

  await page.screenshot({
    path: test.info().outputPath("PL-07-populated-form-ownership.png"),
    fullPage: true,
  });

  // PL-OW-05: Switch to Single Cylinder
  await dialog
    .getByRole("radio", {
      name: "Single Cylinder",
      exact: true,
    })
    .check();

  await expect(
    dialog.getByRole("heading", {
      name: "Create Cylinder",
      exact: true,
    }),
  ).toBeVisible();

  const cylinderOwnership = dialog.locator("input[readonly]");

  await expect(cylinderOwnership).toHaveValue("Company");

  await expect(cylinderOwnership).not.toBeEditable();

  // Switch back to Pallet
  await dialog
    .getByRole("radio", {
      name: "Pallet",
      exact: true,
    })
    .check();

  await expect(
    dialog.getByRole("heading", {
      name: "Create Pallet",
      exact: true,
    }),
  ).toBeVisible();

  const finalOwnership = dialog.locator("input[readonly]");

  await expect(finalOwnership).toHaveCount(1);

  await expect(finalOwnership).toHaveValue("Company");

  await expect(finalOwnership).not.toBeEditable();

  console.log("PL-OW-05: Ownership retained after mode switching");

  // 3. Print final summary
  console.log("\n========== PL-07 FINAL SUMMARY ==========");

  console.table([
    {
      testId: "PL-OW-01",
      scenario: "Default ownership",
      status: "PASS",
    },
    {
      testId: "PL-OW-02",
      scenario: "Read-only state",
      status: "PASS",
    },
    {
      testId: "PL-OW-03",
      scenario: "Keyboard modification",
      status: "PASS",
    },
    {
      testId: "PL-OW-04",
      scenario: "Ownership after form population",
      status: "PASS",
    },
    {
      testId: "PL-OW-05",
      scenario: "Ownership after mode switching",
      status: "PASS",
    },
  ]);

  console.table([
    {
      ownership: await finalOwnership.inputValue(),
      editable: await finalOwnership.isEditable(),
      scenariosPassed: 5,
    },
  ]);

  // 4. Capture final evidence
  await page.screenshot({
    path: test.info().outputPath("PL-07-final-ownership.png"),
    fullPage: true,
  });

  // 5. Cancel without saving
  await dialog
    .getByRole("button", {
      name: "Cancel",
      exact: true,
    })
    .click();

  await expect(dialog).not.toBeVisible();

  // 6. Ensure no write requests occurred
  expect(blockedWrites).toHaveLength(0);

  console.log("Blocked writes:", blockedWrites);

  console.log("\nPL-07 execution: COMPLETED");
});
