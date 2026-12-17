import { test, expect } from "@playwright/test";
import { protectAssetEditRequests, openAssetForEditing, openEditDialog, inspectEditOptions, selectEditOption, snapshotEditForm, type EditKind } from "../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });
test.describe.configure({ timeout: 60000 });

// ==========================================
// AL-ED-16 / AL-ED-17
// Cancel editing
// ==========================================

const cancelScenarios: {
  id: string;
  kind: EditKind;
}[] = [
  { id: "AL-ED-16", kind: "cylinder" },
  { id: "AL-ED-17", kind: "pallet" },
];

for (const scenario of cancelScenarios) {
  /**
   * Test ID: AL-ED-16, AL-ED-17
   * Role: Admin
   * Module: Assets
   * Objective: Change form values, cancel or reopen the editor, and compare the restored form and row with the original.
   * Steps: Change form values, cancel or reopen the editor, and compare the restored form and row with the original.
   * Expected Result: Assertions confirm the stated behavior without persisting an application mutation.
   * Data Safety: Asset updates are intercepted; no changes are persisted.
   * Known Defect: None identified.
   */
  test(`Admin - ${scenario.id} - Cancel ${scenario.kind} edit`, async ({
    page,
  }) => {
    const writes = await protectAssetEditRequests(page);

    const form = await openAssetForEditing(page, scenario.kind);

    const originalRow = form.originalRowSnapshot;
    const originalForm = await snapshotEditForm(form.dialog);
    const timestamp = Date.now();
    const changedBarcode = `CA${timestamp}`;
    const changedSerial = `CANCEL-${timestamp}`;
    await form.barcode.fill(changedBarcode);
    await expect(form.barcode).toHaveValue(changedBarcode);
    await form.serialNumber.fill(changedSerial);
    await expect(form.serialNumber).toHaveValue(changedSerial);
    if (await form.serialReasonLabel.isVisible()) {
      await expect(form.barcodeAfterSerialChange).toHaveValue(changedBarcode);
    } else {
      await expect(form.barcode).toHaveValue(changedBarcode);
    }

    await form.description.fill("Unsaved automation changes");

    await expect(form.description).toHaveValue("Unsaved automation changes");

    // Modify Branch using a valid alternative.
    const branchOptions = await inspectEditOptions(page, form.dropdowns.nth(0));

    const alternative = branchOptions.find(
      (branch) => branch !== form.asset.branch?.name,
    );

    expect(alternative).toBeDefined();

    if (!alternative) {
      throw new Error("Alternative branch unavailable");
    }

    await selectEditOption(page, form.dropdowns.nth(0), alternative);

    await form.cancelButton.click();

    await expect(form.dialog).toBeHidden();

    await expect(form.row).toBeVisible();

    await expect(form.row.getByRole("cell").nth(0)).toHaveText(
      form.asset.serialNumber,
    );

    await expect(form.row.getByRole("cell").nth(1)).toHaveText(
      form.asset.barcode,
    );

    expect(await form.row.ariaSnapshot()).toBe(originalRow);
    const reopened = await openEditDialog(page, form.asset);
    expect(await snapshotEditForm(reopened.dialog)).toEqual(originalForm);
    await reopened.cancelButton.click();
    await expect(reopened.dialog).toBeHidden();
    expect(writes).toHaveLength(0);
  });
}

// ==========================================
// AL-ED-18
// Cancel and reopen both forms
// ==========================================

/**
 * Test ID: AL-ED-18
 * Role: Admin
 * Module: Assets
 * Objective: verify edit form reset on reopening.
 * Steps: Change form values, cancel or reopen the editor, and compare the restored form and row with the original.
 * Expected Result: Assertions confirm the stated behavior without persisting an application mutation.
 * Data Safety: Asset updates are intercepted; no changes are persisted.
 * Known Defect: None identified.
 */
test("Admin - AL-ED-18 - Verify edit form reset on reopening", async ({
  page,
}) => {
  test.setTimeout(90000);

  const writes = await protectAssetEditRequests(page);

  for (const kind of ["cylinder", "pallet"] as const) {
    const form = await openAssetForEditing(page, kind);

    const original = await snapshotEditForm(form.dialog);

    const timestamp = Date.now();
    await form.barcode.fill(`RE${timestamp}`);
    await expect(form.barcode).toHaveValue(`RE${timestamp}`);
    await form.serialNumber.fill(`RESET-${timestamp}`);
    await expect(form.serialNumber).toHaveValue(`RESET-${timestamp}`);

    await form.description.fill("This change must be discarded");

    const changed = await snapshotEditForm(form.dialog);

    expect(changed).not.toEqual(original);

    await form.cancelButton.click();

    await expect(form.dialog).toBeHidden();

    // Reopen the same asset without reloading.
    const reopened = await openEditDialog(page, form.asset);

    const actual = await snapshotEditForm(reopened.dialog);

    expect(actual).toEqual(original);

    await reopened.cancelButton.click();

    await expect(reopened.dialog).toBeHidden();

    console.log(`${kind} edit form reset: PASSED`);
  }

  expect(writes).toHaveLength(0);
});
