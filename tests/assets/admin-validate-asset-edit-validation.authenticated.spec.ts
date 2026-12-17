import { test, expect } from "@playwright/test";
import { protectAssetEditRequests, openAssetForEditing, assertDropdownValue, inspectEditOptions, expectNoAssetUpdate, selectedDropdownValue} from "../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });
test.describe.configure({ timeout: 60000 });

// ==========================================
// AL-ED-09
// Mandatory Cylinder serial number
// ==========================================

/**
 * Test ID: AL-ED-09
 * Role: Admin
 * Module: Assets
 * Objective: Verify reject empty Cylinder serial number.
 * Steps: Enter invalid or boundary values and verify validation prevents an intercepted update request.
 * Expected Result: Assertions confirm the stated behavior without persisting an application mutation.
 * Data Safety: Asset updates are intercepted; no changes are persisted.
 * Known Defect: None identified.
 */
test("Admin - AL-ED-09 - Reject empty Cylinder serial number", async ({
  page,
}) => {
  const writes = await protectAssetEditRequests(page);

  const form = await openAssetForEditing(page, "cylinder");

  await form.serialNumber.clear();

  await expect(form.serialNumber).toHaveValue("");

  await expectNoAssetUpdate(page, form.dialog, form.saveButton, writes);
});

// ==========================================
// AL-ED-10
// Mandatory barcode for both asset kinds
// ==========================================

/**
 * Test ID: AL-ED-10
 * Role: Admin
 * Module: Assets
 * Objective: Verify reject empty barcode.
 * Steps: Enter invalid or boundary values and verify validation prevents an intercepted update request.
 * Expected Result: Assertions confirm the stated behavior without persisting an application mutation.
 * Data Safety: Asset updates are intercepted; no changes are persisted.
 * Known Defect: None identified.
 */
test("Admin - AL-ED-10 - Reject empty barcode", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);

  for (const kind of ["cylinder", "pallet"] as const) {
    const form = await openAssetForEditing(page, kind);

    await form.barcode.clear();

    await expect(form.barcode).toHaveValue("");

    await expectNoAssetUpdate(page, form.dialog, form.saveButton, writes);

    await form.cancelButton.click();

    await expect(form.dialog).toBeHidden();
  }

  expect(writes).toHaveLength(0);
});

// ==========================================
// AL-ED-11
// Barcode length consistency with creation
// ==========================================

/**
 * Test ID: AL-ED-11
 * Role: Admin
 * Module: Assets
 * Objective: validate edit barcode maximum length.
 * Steps: Enter invalid or boundary values and verify validation prevents an intercepted update request.
 * Expected Result: Assertions confirm the stated behavior without persisting an application mutation.
 * Data Safety: Asset updates are intercepted; no changes are persisted.
 * Known Defect: None identified.
 */
test("Admin - AL-ED-11 - Validate edit barcode maximum length", async ({
  page,
}) => {
  const writes = await protectAssetEditRequests(page);

  const form = await openAssetForEditing(page, "pallet");

  const longBarcode = "1234567890123456";

  await form.barcode.fill(longBarcode);

  const actualBarcode = await form.barcode.inputValue();

  console.log({
    submittedLength: longBarcode.length,
    actualLength: actualBarcode.length,
    nativeMaxLength: await form.barcode.getAttribute("maxlength"),
  });

  // Accept native restriction to 15 characters.
  // Otherwise verify submission is prevented.
  if (actualBarcode.length > 15) {
    await expectNoAssetUpdate(page, form.dialog, form.saveButton, writes);
  } else {
    expect(actualBarcode).toBe(longBarcode.slice(0, 15));

    expect(writes).toHaveLength(0);
  }
});

// ==========================================
// AL-ED-12
// Mandatory dropdown option integrity
// ==========================================

/**
 * Test ID: AL-ED-12
 * Role: Admin
 * Module: Assets
 * Objective: verify mandatory dropdown options.
 * Steps: Enter invalid or boundary values and verify validation prevents an intercepted update request.
 * Expected Result: Assertions confirm the stated behavior without persisting an application mutation.
 * Data Safety: Asset updates are intercepted; no changes are persisted.
 * Known Defect: None identified.
 */
test("Admin - AL-ED-12 - Verify mandatory dropdown options", async ({
  page,
}) => {
  const writes = await protectAssetEditRequests(page);

  const form = await openAssetForEditing(page, "cylinder");

  for (const dropdown of await form.dropdowns.all()) {
    const currentValue = (
      await selectedDropdownValue(dropdown).innerText()
    ).trim();

    expect(currentValue).not.toBe("");

    const options = await inspectEditOptions(page, dropdown);

    expect(options).toContain(currentValue);

    for (const option of options) {
      expect(option.trim()).not.toBe("");

      expect(option).not.toMatch(/^(none|clear|select|not applicable)$/i);
    }

    await assertDropdownValue(dropdown, currentValue);
  }

  expect(writes).toHaveLength(0);
});
