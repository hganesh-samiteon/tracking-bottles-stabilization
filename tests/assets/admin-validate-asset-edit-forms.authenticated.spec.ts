import { test, expect } from "@playwright/test";
import { protectAssetEditRequests, openAssetForEditing, formatAssetDate, assertDropdownValue, inspectEditOptions, type EditKind } from "../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });
test.describe.configure({ timeout: 60000 });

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
/**
 * Test ID: AL-ED-01, AL-ED-02
 * Role: Admin
 * Module: Assets
 * Objective: Verify Cylinder and Pallet edit form structure and initial values.
 * Steps: Open the asset editor and verify the corresponding form values against the selected asset.
 * Expected Result: The expected fields are displayed and no asset change is persisted.
 * Data Safety: Asset updates are intercepted; no changes are persisted.
 * Known Defect: None identified.
 */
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
/**
 * Test ID: AL-ED-03, AL-ED-04
 * Role: Admin
 * Module: Assets
 * Objective: Verify Cylinder and Pallet identifiers and description match their source records.
 * Steps: Open the asset editor and verify the corresponding form values against the selected asset.
 * Expected Result: The expected fields are displayed and no asset change is persisted.
 * Data Safety: Asset updates are intercepted; no changes are persisted.
 * Known Defect: None identified.
 */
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

/**
 * Test ID: AL-ED-05
 * Role: Admin
 * Module: Assets
 * Objective: Verify Cylinder configuration fields and dropdown options.
 * Steps: Open the asset editor and verify the corresponding form values against the selected asset.
 * Expected Result: The expected fields are displayed and no asset change is persisted.
 * Data Safety: Asset updates are intercepted; no changes are persisted.
 * Known Defect: None identified.
 */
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

/**
 * Test ID: AL-ED-06
 * Role: Admin
 * Module: Assets
 * Objective: Verify Cylinder manufacture, last-test, and retest date values.
 * Steps: Open the asset editor and verify the corresponding form values against the selected asset.
 * Expected Result: The expected fields are displayed and no asset change is persisted.
 * Data Safety: Asset updates are intercepted; no changes are persisted.
 * Known Defect: None identified.
 */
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

/**
 * Test ID: AL-ED-07
 * Role: Admin
 * Module: Assets
 * Objective: Verify Pallet configuration and absence of Cylinder-only fields.
 * Steps: Open the asset editor and verify the corresponding form values against the selected asset.
 * Expected Result: The expected fields are displayed and no asset change is persisted.
 * Data Safety: Asset updates are intercepted; no changes are persisted.
 * Known Defect: None identified.
 */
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

/**
 * Test ID: AL-ED-08
 * Role: Admin
 * Module: Assets
 * Objective: Verify ownership remains read-only for Cylinder and Pallet edits.
 * Steps: Open the asset editor and verify the corresponding form values against the selected asset.
 * Expected Result: The expected fields are displayed and no asset change is persisted.
 * Data Safety: Asset updates are intercepted; no changes are persisted.
 * Known Defect: None identified.
 */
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
