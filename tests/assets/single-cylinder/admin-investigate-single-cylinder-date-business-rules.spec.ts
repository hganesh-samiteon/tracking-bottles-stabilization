import { test, expect } from "@playwright/test";
import { openAddAssetForm} from "../../../helpers/cylinder-form.helper";

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Single Cylinder
 * Objective: Verify investigate Single Cylinder date business rules using the explicit actions and assertions in this test.
 * Steps: Follow the investigate Single Cylinder date business rules flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - investigate Single Cylinder date business rules", async ({
  page,
}) => {
  const dialog = await openAddAssetForm(page);

  await dialog
    .getByRole("radio", {
      name: "Single Cylinder",
      exact: true,
    })
    .check();

  await expect(
    dialog.getByText("Loading templates…", {
      exact: true,
    }),
  ).not.toBeVisible();

  const dateInputs = dialog.getByPlaceholder("MM/DD/YYYY");

  await expect(dateInputs).toHaveCount(3);

  const manufactureDate = dateInputs.nth(0);
  const latestTestDate = dateInputs.nth(1);
  const retestDueDate = dateInputs.nth(2);

  const scenarios = [
    {
      id: "DT-01",
      name: "Valid date sequence",
      manufacture: "01/15/2020",
      latestTest: "01/15/2025",
      retest: "01/15/2030",
      expectedValid: true,
    },
    {
      id: "DT-02",
      name: "Manufacture and Latest Test equal",
      manufacture: "01/15/2020",
      latestTest: "01/15/2020",
      retest: "01/15/2030",
      expectedValid: true,
    },
    {
      id: "DT-03",
      name: "Latest Test before Manufacture",
      manufacture: "01/15/2020",
      latestTest: "01/15/2019",
      retest: "01/15/2030",
      expectedValid: false,
    },
    {
      id: "DT-04",
      name: "Retest before Latest Test",
      manufacture: "01/15/2020",
      latestTest: "01/15/2025",
      retest: "01/15/2024",
      expectedValid: false,
    },
    {
      id: "DT-05",
      name: "Retest equals Latest Test",
      manufacture: "01/15/2020",
      latestTest: "01/15/2025",
      retest: "01/15/2025",
      expectedValid: false,
    },
    {
      id: "DT-06",
      name: "Retest before Manufacture",
      manufacture: "01/15/2020",
      latestTest: "01/15/2025",
      retest: "01/15/2019",
      expectedValid: false,
    },
  ];

  const results = [];

  for (const scenario of scenarios) {
    console.log(`\n========== ${scenario.id}: ${scenario.name} ==========`);

    // 1. Reset all date fields
    for (const field of [retestDueDate, latestTestDate, manufactureDate]) {
      await field.clear();
      await field.blur();
    }

    // 2. Capture initial form content
    const initialContent = await dialog.innerText();

    // 3. Enter scenario dates
    await manufactureDate.fill(scenario.manufacture);
    await manufactureDate.blur();

    await latestTestDate.fill(scenario.latestTest);
    await latestTestDate.blur();

    await retestDueDate.fill(scenario.retest);
    await retestDueDate.blur();

    // 4. Inspect actual retained values
    const actualManufacture = await manufactureDate.inputValue();

    const actualLatestTest = await latestTestDate.inputValue();

    const actualRetest = await retestDueDate.inputValue();

    const valuesRetained =
      actualManufacture === scenario.manufacture &&
      actualLatestTest === scenario.latestTest &&
      actualRetest === scenario.retest;

    // 5. Inspect invalid field indicators
    const invalidFields = await dateInputs.evaluateAll((elements) =>
      elements.map((element, index) => {
        const input = element as HTMLInputElement;

        return {
          index,
          ariaInvalid: input.getAttribute("aria-invalid"),
          nativeValid: input.validity.valid,
          validationMessage: input.validationMessage,
        };
      }),
    );

    // 6. Inspect newly displayed form messages
    const updatedContent = await dialog.innerText();

    const initialLines = initialContent
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    const newMessages = updatedContent
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .filter((line) => !initialLines.includes(line));

    // 7. Inspect Create Cylinder button
    const createButtonEnabled = await dialog
      .getByRole("button", {
        name: "Create Cylinder",
        exact: true,
      })
      .isEnabled();

    console.log("Expected valid:", scenario.expectedValid);
    console.log("Manufacture Date:", actualManufacture);
    console.log("Latest Test Date:", actualLatestTest);
    console.log("Retest Due Date:", actualRetest);
    console.log("All values retained:", valuesRetained);
    console.log("Create button enabled:", createButtonEnabled);
    console.log("New form messages:", newMessages);

    console.table(invalidFields);

    results.push({
      id: scenario.id,
      scenario: scenario.name,
      expectedValid: scenario.expectedValid,
      valuesRetained,
      invalidFieldCount: invalidFields.filter(
        (field) => field.ariaInvalid === "true" || !field.nativeValid,
      ).length,
      newMessages: newMessages.join(" | "),
      createButtonEnabled,
    });

    // Verify the known valid sequences remain intact
    if (scenario.expectedValid) {
      await expect(manufactureDate).toHaveValue(scenario.manufacture);

      await expect(latestTestDate).toHaveValue(scenario.latestTest);

      await expect(retestDueDate).toHaveValue(scenario.retest);
    }

    await page.screenshot({
      path: test.info().outputPath(`${scenario.id}-date-validation.png`),
      fullPage: true,
    });
  }

  console.log("\n========== DATE BUSINESS RULE SUMMARY ==========");

  console.table(results);

  // 8. Cancel without creating an asset
  await dialog
    .getByRole("button", {
      name: "Cancel",
      exact: true,
    })
    .click();

  await expect(dialog).not.toBeVisible();

  console.log("\nDate business rule investigation: COMPLETED");
});
