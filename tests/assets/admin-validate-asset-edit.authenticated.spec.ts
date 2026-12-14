import { test, expect } from "@playwright/test";

import {
  protectAssetEditRequests,
  openAssetForEditing,
  openEditDialog,
  formatAssetDate,
  assertDropdownValue,
  inspectEditOptions,
  selectEditOption,
  snapshotEditForm,
  captureAssetUpdate,
  expectNoAssetUpdate,
  selectedDropdownValue,
  type EditKind,
} from "../../helpers/asset-edit.helper";

test.use({
  serviceWorkers: "block",
});

test.describe.configure({
  timeout: 60000,
});

// ==========================================
// AL-ED-01 / AL-ED-02
// Verify edit forms
// ==========================================

const formScenarios: {
  id: string;
  kind: EditKind;
  textboxes: number;
  dropdowns: number;
  dates: number;
}[] = [
  {
    id: "AL-ED-01",
    kind: "cylinder",
    textboxes: 7,
    dropdowns: 7,
    dates: 3,
  },
  {
    id: "AL-ED-02",
    kind: "pallet",
    textboxes: 4,
    dropdowns: 3,
    dates: 0,
  },
];

for (const scenario of formScenarios) {
  test(`Admin - ${scenario.id} - Verify ${scenario.kind} edit form`, async ({
    page,
  }) => {
    const writes = await protectAssetEditRequests(page);

    const form = await openAssetForEditing(page, scenario.kind);

    await expect(form.textboxes).toHaveCount(scenario.textboxes);

    await expect(form.dropdowns).toHaveCount(scenario.dropdowns);

    await expect(form.dates).toHaveCount(scenario.dates);

    await expect(form.saveButton).toBeEnabled();

    await expect(form.cancelButton).toBeEnabled();

    await expect(form.serialNumber).toBeEditable();

    await expect(form.barcode).toBeEditable();

    await expect(form.description).toBeEditable();

    expect(writes).toHaveLength(0);
  });
}

// ==========================================
// AL-ED-03 / AL-ED-04
// Identifier consistency
// ==========================================

const identifierScenarios: {
  id: string;
  kind: EditKind;
}[] = [
  { id: "AL-ED-03", kind: "cylinder" },
  { id: "AL-ED-04", kind: "pallet" },
];

for (const scenario of identifierScenarios) {
  test(`Admin - ${scenario.id} - Verify ${scenario.kind} identifiers`, async ({
    page,
  }) => {
    const writes = await protectAssetEditRequests(page);

    const form = await openAssetForEditing(page, scenario.kind);

    const { asset } = form;

    await expect(form.serialNumber).toHaveValue(asset.serialNumber);

    await expect(form.barcode).toHaveValue(asset.barcode);

    expect(form.originalRowCells[0].trim()).toBe(asset.serialNumber);
    expect(form.originalRowCells[1].trim()).toBe(asset.barcode);

    await expect(form.description).toHaveValue(asset.description ?? "");

    expect(writes).toHaveLength(0);
  });
}

// ==========================================
// AL-ED-05
// Cylinder configuration fields
// ==========================================

test("Admin - AL-ED-05 - Verify Cylinder configuration", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);

  const form = await openAssetForEditing(page, "cylinder");

  const { asset, dropdowns } = form;

  const expectedValues = [
    asset.branch?.name ?? "",
    asset.type.name,
    asset.productCode ?? "",
    asset.manufacturer?.name ?? "",
    asset.capacity?.name ?? "",
    asset.valve?.code ?? "",
    asset.fillStatus === "FULL" ? "Full" : "Empty",
  ];

  for (let index = 0; index < expectedValues.length; index++) {
    await assertDropdownValue(dropdowns.nth(index), expectedValues[index]);
  }

  const types = await inspectEditOptions(page, dropdowns.nth(1));

  expect(types).toContain(asset.type.name);

  expect(types).not.toContain("CYL-PAL RENTAL");

  const products = await inspectEditOptions(page, dropdowns.nth(2));

  expect(products).toContain(asset.productCode);

  const fillOptions = await inspectEditOptions(page, dropdowns.nth(6));

  expect(fillOptions.sort()).toEqual(["Empty", "Full"]);

  expect(writes).toHaveLength(0);
});

// ==========================================
// AL-ED-06
// Cylinder dates
// ==========================================

test("Admin - AL-ED-06 - Verify Cylinder date values", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);

  const form = await openAssetForEditing(page, "cylinder");

  await expect(form.dates).toHaveCount(3);

  const expectedDates = [
    form.asset.mfgDate,
    form.asset.lastTestDate,
    form.asset.retestDate,
  ];

  for (let index = 0; index < 3; index++) {
    await expect(form.dates.nth(index)).toHaveValue(
      formatAssetDate(expectedDates[index]),
    );

    await expect(form.dates.nth(index)).toBeEditable();

    await expect(form.dates.nth(index)).toHaveAttribute("maxlength", "10");
  }

  expect(writes).toHaveLength(0);
});

// ==========================================
// AL-ED-07
// Pallet configuration fields
// ==========================================

test("Admin - AL-ED-07 - Verify Pallet configuration", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);

  const form = await openAssetForEditing(page, "pallet");

  const { asset, dropdowns } = form;

  await assertDropdownValue(dropdowns.nth(0), asset.branch?.name ?? "");

  await assertDropdownValue(dropdowns.nth(1), asset.type.name);

  await assertDropdownValue(dropdowns.nth(2), asset.manufacturer?.name ?? "");

  const types = await inspectEditOptions(page, dropdowns.nth(1));

  expect(types).toContain(asset.type.name);

  for (const cylinderType of ["AC-145", "ARG-180L", "OX-252", "NI-30012PK"]) {
    expect(types).not.toContain(cylinderType);
  }

  await expect(form.dates).toHaveCount(0);

  await expect(
    form.dialog.getByText("Bottle Status", { exact: false }),
  ).toHaveCount(0);

  await expect(
    form.dialog.getByText("Product Code", { exact: false }),
  ).toHaveCount(0);

  expect(writes).toHaveLength(0);
});

// ==========================================
// AL-ED-08
// Read-only ownership
// ==========================================

test("Admin - AL-ED-08 - Verify read-only ownership", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);

  for (const kind of ["cylinder", "pallet"] as const) {
    const form = await openAssetForEditing(page, kind);

    await expect(form.ownership).toHaveValue("Company");

    await expect(form.ownership).not.toBeEditable();

    await expect(form.ownership).toHaveJSProperty("readOnly", true);

    await form.ownership.click();

    await form.ownership.press("Control+A");

    await form.ownership.press("Backspace");

    await expect(form.ownership).toHaveValue("Company");

    await form.cancelButton.click();

    await expect(form.dialog).toBeHidden();
  }

  expect(writes).toHaveLength(0);
});

// ==========================================
// AL-ED-09
// Mandatory Cylinder serial number
// ==========================================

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

// ==========================================
// AL-ED-13 / AL-ED-14
// Update request interception
// ==========================================

const updateScenarios: {
  id: string;
  kind: EditKind;
}[] = [
  { id: "AL-ED-13", kind: "cylinder" },
  { id: "AL-ED-14", kind: "pallet" },
];

for (const scenario of updateScenarios) {
  test(`Admin - ${scenario.id} - Verify ${scenario.kind} update payload`, async ({
    page,
  }) => {
    const writes = await protectAssetEditRequests(page);

    const form = await openAssetForEditing(page, scenario.kind);

    const description = `Automation edit ${scenario.id}-${Date.now()}`;

    await form.description.fill(description);

    await expect(form.description).toHaveValue(description);

    const update = await captureAssetUpdate(
      form.saveButton,
      writes,
      form.asset.id,
    );

    console.log("\n========== CAPTURED UPDATE PAYLOAD ==========");

    console.log(JSON.stringify(update, null, 2));

    await test.info().attach(`${scenario.id}-update-payload`, {
      body: JSON.stringify(
        {
          originalAsset: form.asset,
          expectedDescription: description,
          update,
          writes,
        },
        null,
        2,
      ),
      contentType: "application/json",
    });

    expect(update.payload).toEqual(
      expect.objectContaining({
        description,
      }),
    );

    // Check unchanged identifiers if included.
    // Supports both full and partial updates.
    const payload = update.payload as Record<string, unknown>;

    if ("serialNumber" in payload) {
      expect(payload.serialNumber).toBe(form.asset.serialNumber);
    }

    if ("barcode" in payload) {
      expect(payload.barcode).toBe(form.asset.barcode);
    }

    if ("isPallet" in payload) {
      expect(payload.isPallet).toBe(form.asset.isPallet);
    }

    console.log("Update intercepted and blocked successfully.");
  });
}

// ==========================================
// AL-ED-15
// Verify modified fields in update payload
// ==========================================

test("Admin - AL-ED-15 - Verify modified Cylinder update fields", async ({
  page,
}) => {
  const writes = await protectAssetEditRequests(page);

  const form = await openAssetForEditing(page, "cylinder");

  const timestamp = Date.now();

  const serialNumber = `AUTO-EDIT-${timestamp}`;

  const barcode = `ED${timestamp}`;

  const description = `Automation modified Cylinder ${timestamp}`;
  const serialChangeReason = "Automation serial number correction";
  const barcodeChangeReason = "Automation barcode correction";

  await form.serialNumber.fill(serialNumber);
  await expect(form.serialReasonLabel).toBeVisible();
  await expect(form.textboxes).toHaveCount(8);
  await form.serialNumberChangeReason.fill(serialChangeReason);

  await expect(form.barcodeAfterSerialChange).toHaveValue(form.asset.barcode);
  await form.barcodeAfterSerialChange.fill(barcode);
  await expect(
    form.dialog.getByText("Barcode Change Reason", { exact: false }),
  ).toBeVisible();
  await expect(form.textboxes).toHaveCount(9);
  await form.barcodeChangeReasonAfterSerialChange.fill(barcodeChangeReason);
  await form.description.fill(description);

  const expectedFillStatus =
    form.asset.fillStatus === "FULL" ? "Empty" : "Full";
  await selectEditOption(page, form.dropdowns.nth(6), expectedFillStatus);

  await expect(form.serialNumber).toHaveValue(serialNumber);
  await expect(form.serialNumberChangeReason).toHaveValue(serialChangeReason);
  await expect(form.barcodeAfterSerialChange).toHaveValue(barcode);
  await expect(form.barcodeChangeReasonAfterSerialChange).toHaveValue(
    barcodeChangeReason,
  );
  await expect(form.description).toHaveValue(description);
  console.log("\n========== FINAL MODIFIED FORM ==========");
  console.log(await form.dialog.ariaSnapshot());

  const update = await captureAssetUpdate(
    form.saveButton,
    writes,
    form.asset.id,
  );

  await test.info().attach("AL-ED-15-modified-payload", {
    body: JSON.stringify(update, null, 2),
    contentType: "application/json",
  });

  expect(update.method).toBe("PATCH");
  expect(update.endpoint).toBe(`/api/proxy/assets/${form.asset.id}`);
  expect.soft(update.payload).toEqual(
    expect.objectContaining({
      serialNumber,
      serialNumberChangeReason: serialChangeReason,
      barcode,
      barcodeChangeReason,
      fillStatus: expectedFillStatus.toUpperCase(),
    }),
  );
  expect
    .soft(update.payload, "Modified Cylinder description must be submitted")
    .toEqual(expect.objectContaining({ description }));
  console.log("Update request intercepted and blocked.");
});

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
