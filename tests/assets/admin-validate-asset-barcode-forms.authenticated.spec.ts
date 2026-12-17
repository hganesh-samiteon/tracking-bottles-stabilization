import { test, expect } from "@playwright/test";
import { protectAssetEditRequests } from "../../helpers/asset-edit.helper";
import { openBarcodeDialog, openAssetBarcode, generateBarcode, kinds } from "../../helpers/asset-barcode.helper";

test.use({ serviceWorkers: "block" });
test.describe.configure({ timeout: 90000 });

// ==========================================
// AL-BC-01 / AL-BC-02
// Initial form and existing data
// ==========================================

const formScenarios = [
  { id: "AL-BC-01", kind: "Cylinders" },
  { id: "AL-BC-02", kind: "Pallets" },
] as const;

for (const scenario of formScenarios) {
  /**
   * Test ID: AL-BC-01, AL-BC-02
   * Role: Admin
   * Module: Assets
   * Objective: Open the selected barcode dialog and verify its current value, required controls, and constraints.
   * Steps: Open the selected barcode dialog and verify its current value, required controls, and constraints.
   * Expected Result: Assertions confirm the stated behavior without persisting an application mutation.
   * Data Safety: Barcode updates are intercepted; no changes are persisted.
   * Known Defect: None identified.
   */
  test(`Admin - ${scenario.id} - Verify ${scenario.kind} barcode form`, async ({
    page,
  }) => {
    const writes = await protectAssetEditRequests(page);

    const form = await openAssetBarcode(page, scenario.kind);

    await expect(
      form.dialog.getByRole("heading", {
        name: form.title,
        exact: true,
      }),
    ).toBeVisible();

    await expect(form.dialog.getByRole("textbox")).toHaveCount(2);

    await expect(form.barcode).toBeVisible();
    await expect(form.barcode).toBeEditable();

    await expect(form.barcode).toHaveValue(form.asset.barcode);

    // Verify API, table and dialog consistency.
    expect(form.originalCells[0].trim()).toBe(form.asset.serialNumber);

    expect(form.originalCells[1].trim()).toBe(form.asset.barcode);

    await expect(form.reason).toBeVisible();
    await expect(form.reason).toBeEditable();
    await expect(form.reason).toHaveValue("");

    const barcodeLabel = form.dialog.locator("label").filter({
      hasText: /^Barcode\s*\*$/,
    });

    const reasonLabel = form.dialog.locator("label").filter({
      hasText: /^Reason for Change\s*\*$/,
    });

    await expect(barcodeLabel).toHaveCount(1);
    await expect(barcodeLabel).toBeVisible();

    await expect(reasonLabel).toHaveCount(1);
    await expect(reasonLabel).toBeVisible();

    // Verify mandatory asterisks independently.
    await expect(barcodeLabel.locator("span")).toHaveText("*");
    await expect(reasonLabel.locator("span")).toHaveText("*");

    await expect(form.saveButton).toBeVisible();
    await expect(form.cancelButton).toBeEnabled();
    await expect(form.closeButton).toBeEnabled();

    await expect(form.barcode).toHaveAttribute("maxlength", "15");

    console.log(await form.dialog.ariaSnapshot());

    await form.cancelButton.click();

    await expect(form.dialog).toBeHidden();

    expect(writes).toHaveLength(0);

    console.log(`${scenario.id}: PASSED`);
  });
}

// ==========================================
// AL-BC-03
// Mandatory field validation
// ==========================================

/**
 * Test ID: AL-BC-03
 * Role: Admin
 * Module: Assets
 * Objective: validate mandatory barcode and reason.
 * Steps: Open the selected barcode dialog and verify its current value, required controls, and constraints.
 * Expected Result: Assertions confirm the stated behavior without persisting an application mutation.
 * Data Safety: Barcode updates are intercepted; no changes are persisted.
 * Known Defect: None identified.
 */
test("Admin - AL-BC-03 - Validate mandatory barcode and reason", async ({
  page,
}) => {
  test.setTimeout(120000);

  const writes = await protectAssetEditRequests(page);

  const scenarios = [
    {
      name: "Empty barcode",
      barcode: "",
      reason: "Automation barcode validation",
    },
    {
      name: "Empty reason",
      barcode: generateBarcode(),
      reason: "",
    },
    {
      name: "Whitespace-only reason",
      barcode: generateBarcode(),
      reason: "   ",
    },
  ];

  for (const kind of kinds) {
    let form = await openAssetBarcode(page, kind);

    for (const scenario of scenarios) {
      console.log(`\n========== ${kind}: ${scenario.name} ==========`);

      await form.barcode.fill(scenario.barcode);
      await form.reason.fill(scenario.reason);

      await expect(form.barcode).toHaveValue(scenario.barcode);

      await expect(form.reason).toHaveValue(scenario.reason);

      const initialCount = writes.length;

      if (await form.saveButton.isEnabled()) {
        await form.saveButton.click();
      }

      // Bounded observation for invalid submissions.
      await page.waitForTimeout(1500);

      console.log(await page.locator("body").ariaSnapshot());

      const newWrites = writes.slice(initialCount);

      console.log("Unexpected writes:", JSON.stringify(newWrites, null, 2));

      expect
        .soft(newWrites, `${kind}: ${scenario.name} must not submit`)
        .toHaveLength(0);

      const dialogVisible = await form.dialog.isVisible();

      expect
        .soft(dialogVisible, "Invalid submission must keep the dialog open")
        .toBe(true);

      if (dialogVisible) {
        await form.cancelButton.click();
        await expect(form.dialog).toBeHidden();
      }

      // Reset before the next negative scenario.
      form = await openBarcodeDialog(page, form.asset);

      await expect(form.barcode).toHaveValue(form.asset.barcode);

      await expect(form.reason).toHaveValue("");
    }

    await form.cancelButton.click();

    await expect(form.dialog).toBeHidden();
  }
});

// ==========================================
// AL-BC-04
// Maximum barcode length
// ==========================================

/**
 * Test ID: AL-BC-04
 * Role: Admin
 * Module: Assets
 * Objective: validate barcode maximum length.
 * Steps: Open the selected barcode dialog and verify its current value, required controls, and constraints.
 * Expected Result: Assertions confirm the stated behavior without persisting an application mutation.
 * Data Safety: Barcode updates are intercepted; no changes are persisted.
 * Known Defect: None identified.
 */
test("Admin - AL-BC-04 - Validate barcode maximum length", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);

  const scenarios = [
    {
      name: "Below maximum",
      value: "12345678901234",
      expected: "12345678901234",
    },
    {
      name: "Exact maximum",
      value: "123456789012345",
      expected: "123456789012345",
    },
    {
      name: "Above maximum",
      value: "1234567890123456",
      expected: "123456789012345",
    },
    {
      name: "Extremely long barcode",
      value: "A".repeat(100),
      expected: "A".repeat(15),
    },
  ];

  for (const kind of kinds) {
    const form = await openAssetBarcode(page, kind);

    await expect(form.barcode).toHaveAttribute("maxlength", "15");

    for (const scenario of scenarios) {
      await form.barcode.fill(scenario.value);

      const actual = await form.barcode.inputValue();

      console.log({
        kind,
        scenario: scenario.name,
        submittedLength: scenario.value.length,
        actualLength: actual.length,
        actualValue: actual,
      });

      expect.soft(actual).toBe(scenario.expected);

      expect.soft(actual.length).toBeLessThanOrEqual(15);
    }

    await form.cancelButton.click();

    await expect(form.dialog).toBeHidden();
  }

  expect(writes).toHaveLength(0);
});
