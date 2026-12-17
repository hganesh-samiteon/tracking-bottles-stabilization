import { test, expect } from "@playwright/test";
import { getCylinderIdentifierFields, openAddAssetForm} from "../../../helpers/cylinder-form.helper";

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Single Cylinder
 * Objective: Verify verify Serial Number and Barcode Number input behavior using the explicit actions and assertions in this test.
 * Steps: Follow the verify Serial Number and Barcode Number input behavior flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - verify Serial Number and Barcode Number input behavior", async ({
  page,
}) => {
  const dialog = await openAddAssetForm(page);

  await dialog
    .getByRole("radio", {
      name: "Single Cylinder",
      exact: true,
    })
    .check();

  const { serialNumber, barcodeNumber } =
    await getCylinderIdentifierFields(page);

  console.log("\n========== ASSET IDENTIFIER VALIDATION ==========");

  // 1. Verify initial empty values
  await expect(serialNumber).toHaveValue("");
  await expect(barcodeNumber).toHaveValue("");

  console.log("Initial empty values: PASSED");

  // 2. Generate unique test identifiers
  const timestamp = Date.now();

  const testSerial = `AUTO-SN-${timestamp}`;
  const testBarcode = `BC${timestamp}`;
  // 3. Enter Serial Number
  await serialNumber.fill(testSerial);

  await expect(serialNumber).toHaveValue(testSerial);

  console.log("Serial Number input: PASSED");

  // 4. Enter Barcode Number
  await barcodeNumber.fill(testBarcode);

  await expect(barcodeNumber).toHaveValue(testBarcode);

  console.log("Barcode Number input: PASSED");

  // 5. Verify field independence
  await expect(serialNumber).toHaveValue(testSerial);

  await serialNumber.fill("UPDATED-SERIAL-001");

  await expect(barcodeNumber).toHaveValue(testBarcode);

  console.log("Field independence: PASSED");

  // 6. Inspect different input patterns
  const inputPatterns = [
    {
      scenario: "Numeric",
      value: "1234567890",
    },
    {
      scenario: "Alphabetic",
      value: "ABCDEFGHIJ",
    },
    {
      scenario: "Alphanumeric",
      value: "ABC123XYZ",
    },
    {
      scenario: "Hyphen and underscore",
      value: "SN-123_456",
    },
    {
      scenario: "Special characters",
      value: "SN@#$123",
    },
    {
      scenario: "Whitespace only",
      value: "     ",
    },
    {
      scenario: "Leading and trailing spaces",
      value: "  SN123  ",
    },
    {
      scenario: "Long input",
      value: "A".repeat(256),
    },
  ];

  const results = [];

  for (const pattern of inputPatterns) {
    await serialNumber.fill(pattern.value);
    await serialNumber.blur();

    await barcodeNumber.fill(pattern.value);
    await barcodeNumber.blur();

    const actualSerial = await serialNumber.inputValue();

    const actualBarcode = await barcodeNumber.inputValue();

    results.push({
      scenario: pattern.scenario,
      inputLength: pattern.value.length,
      serialLength: actualSerial.length,
      barcodeLength: actualBarcode.length,
      serialUnchanged: actualSerial === pattern.value,
      barcodeUnchanged: actualBarcode === pattern.value,
    });
  }

  console.log("\n========== INPUT PATTERN RESULTS ==========");

  console.table(results);

  // 7. Inspect HTML input restrictions
  const restrictions = [];

  for (const field of [
    { name: "Serial Number", locator: serialNumber },
    { name: "Barcode Number", locator: barcodeNumber },
  ]) {
    restrictions.push({
      field: field.name,
      maxLength: await field.locator.getAttribute("maxlength"),
      minLength: await field.locator.getAttribute("minlength"),
      pattern: await field.locator.getAttribute("pattern"),
      required: await field.locator.getAttribute("required"),
      inputMode: await field.locator.getAttribute("inputmode"),
    });
  }

  console.log("\n========== INPUT RESTRICTIONS ==========");

  console.table(restrictions);
  console.log("\n========== BARCODE BOUNDARY VALIDATION ==========");

  // Verify the discovered HTML restriction
  await expect(barcodeNumber).toHaveAttribute("maxlength", "15");

  // Below maximum length
  await barcodeNumber.fill("A".repeat(14));

  await expect(barcodeNumber).toHaveValue("A".repeat(14));

  console.log("14 characters: PASSED");

  // Exactly maximum length
  await barcodeNumber.fill("A".repeat(15));

  await expect(barcodeNumber).toHaveValue("A".repeat(15));

  console.log("15 characters: PASSED");

  // Above maximum length
  await barcodeNumber.fill("A".repeat(16));

  await expect(barcodeNumber).toHaveValue("A".repeat(15));

  console.log("16 characters truncated to 15: PASSED");

  // Significantly above maximum length
  await barcodeNumber.fill("A".repeat(256));

  await expect(barcodeNumber).toHaveValue("A".repeat(15));

  console.log("256 characters truncated to 15: PASSED");

  console.log("Barcode maximum length validation: PASSED");

  // 8. Clear both fields
  await serialNumber.clear();
  await barcodeNumber.clear();

  await expect(serialNumber).toHaveValue("");
  await expect(barcodeNumber).toHaveValue("");

  console.log("Field clearing: PASSED");

  // 9. Populate fields before cancelling
  await serialNumber.fill(testSerial);
  await barcodeNumber.fill(testBarcode);

  await dialog
    .getByRole("button", {
      name: "Cancel",
      exact: true,
    })
    .click();

  await expect(dialog).not.toBeVisible();

  // 10. Reopen Add Asset
  await page
    .getByRole("button", {
      name: "Add Asset",
      exact: true,
    })
    .click();

  await expect(dialog).toBeVisible();

  await dialog
    .getByRole("radio", {
      name: "Single Cylinder",
      exact: true,
    })
    .check();

  const reopenedFields = await getCylinderIdentifierFields(page);

  // 11. Verify unsaved values were discarded
  await expect(reopenedFields.serialNumber).toHaveValue("");

  await expect(reopenedFields.barcodeNumber).toHaveValue("");

  console.log("Form reset after Cancel: PASSED");

  await dialog
    .getByRole("button", {
      name: "Cancel",
      exact: true,
    })
    .click();

  await expect(dialog).not.toBeVisible();

  console.log("\nSerial Number and Barcode Number investigation: COMPLETED");
});
