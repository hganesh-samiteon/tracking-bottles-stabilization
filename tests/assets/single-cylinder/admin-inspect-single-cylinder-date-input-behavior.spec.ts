import { test, expect } from "@playwright/test";
import { openAddAssetForm} from "../../../helpers/cylinder-form.helper";

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Single Cylinder
 * Objective: Verify inspect Single Cylinder date input behavior using the explicit actions and assertions in this test.
 * Steps: Follow the inspect Single Cylinder date input behavior flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - inspect Single Cylinder date input behavior", async ({
  page,
}) => {
  const dialog = await openAddAssetForm(page);

  await dialog
    .getByRole("radio", {
      name: "Single Cylinder",
      exact: true,
    })
    .check();

  console.log("\n========== DATE FIELD VALIDATION ==========");

  // 1. Locate all three date fields
  const dateInputs = dialog.getByPlaceholder("MM/DD/YYYY");

  await expect(dateInputs).toHaveCount(3);

  const manufactureDate = dateInputs.nth(0);
  const latestTestDate = dateInputs.nth(1);
  const retestDueDate = dateInputs.nth(2);

  const dateFields = [
    {
      name: "Manufacture Date",
      locator: manufactureDate,
    },
    {
      name: "Latest Test Date",
      locator: latestTestDate,
    },
    {
      name: "Retest Due Date",
      locator: retestDueDate,
    },
  ];

  // 2. Verify initial field state
  for (const field of dateFields) {
    await expect(field.locator).toBeEditable();
    await expect(field.locator).toHaveValue("");

    console.log(`${field.name}: Initially empty - PASSED`);
  }

  // 3. Inspect valid and invalid date inputs
  const datePatterns = [
    {
      scenario: "Valid date",
      value: "01/15/2020",
    },
    {
      scenario: "ISO format",
      value: "2020-01-15",
    },
    {
      scenario: "Invalid month",
      value: "13/15/2020",
    },
    {
      scenario: "Invalid day",
      value: "01/32/2020",
    },
    {
      scenario: "Invalid February date",
      value: "02/30/2024",
    },
    {
      scenario: "Valid leap year",
      value: "02/29/2024",
    },
    {
      scenario: "Invalid leap year",
      value: "02/29/2023",
    },
    {
      scenario: "Alphabetic input",
      value: "abcdefghij",
    },
    {
      scenario: "Incomplete date",
      value: "01/15",
    },
    {
      scenario: "Future date",
      value: "01/15/2099",
    },
  ];

  const results = [];

  for (const field of dateFields) {
    for (const pattern of datePatterns) {
      await field.locator.clear();

      await field.locator.fill(pattern.value);

      const beforeBlur = await field.locator.inputValue();

      await field.locator.blur();

      const afterBlur = await field.locator.inputValue();

      results.push({
        field: field.name,
        scenario: pattern.scenario,
        entered: pattern.value,
        beforeBlur,
        afterBlur,
        ariaInvalid: await field.locator.getAttribute("aria-invalid"),
      });

      await field.locator.clear();
      await field.locator.blur();
    }
  }

  console.log("\n========== DATE INPUT RESULTS ==========");

  console.table(results);

  // 4. Inspect HTML field restrictions
  const restrictions = [];

  for (const field of dateFields) {
    restrictions.push({
      field: field.name,
      type: await field.locator.getAttribute("type"),
      maxLength: await field.locator.getAttribute("maxlength"),
      min: await field.locator.getAttribute("min"),
      max: await field.locator.getAttribute("max"),
      pattern: await field.locator.getAttribute("pattern"),
      inputMode: await field.locator.getAttribute("inputmode"),
    });
  }

  console.log("\n========== DATE FIELD RESTRICTIONS ==========");

  console.table(restrictions);

  // 5. Enter a valid date sequence
  await manufactureDate.fill("01/15/2020");
  await manufactureDate.blur();

  await latestTestDate.fill("01/15/2025");
  await latestTestDate.blur();

  await retestDueDate.fill("01/15/2030");
  await retestDueDate.blur();

  console.log("\n========== VALID DATE SEQUENCE ==========");

  console.table([
    {
      field: "Manufacture Date",
      value: await manufactureDate.inputValue(),
    },
    {
      field: "Latest Test Date",
      value: await latestTestDate.inputValue(),
    },
    {
      field: "Retest Due Date",
      value: await retestDueDate.inputValue(),
    },
  ]);

  // 6. Verify valid dates are retained
  await expect(manufactureDate).toHaveValue("01/15/2020");
  await expect(latestTestDate).toHaveValue("01/15/2025");
  await expect(retestDueDate).toHaveValue("01/15/2030");

  console.log("Valid date sequence input: PASSED");

  // 7. Verify date field independence
  await retestDueDate.fill("01/15/2031");
  await retestDueDate.blur();

  await expect(manufactureDate).toHaveValue("01/15/2020");
  await expect(latestTestDate).toHaveValue("01/15/2025");
  await expect(retestDueDate).toHaveValue("01/15/2031");

  console.log("Date field independence: PASSED");

  // 8. Cancel without creating an asset
  await dialog
    .getByRole("button", {
      name: "Cancel",
      exact: true,
    })
    .click();

  await expect(dialog).not.toBeVisible();

  console.log("\nDate input investigation: COMPLETED");
});
