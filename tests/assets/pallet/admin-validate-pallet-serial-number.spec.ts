import { test, expect } from "@playwright/test";

import { openAddAssetForm } from "../../../helpers/cylinder-form.helper";

test.use({
  serviceWorkers: "block",
});

const scenarios = [
  {
    id: "PL-SN-01",
    name: "Initial empty value",
    input: "",
  },
  {
    id: "PL-SN-02",
    name: "Numeric input",
    input: "1234567890",
  },
  {
    id: "PL-SN-03",
    name: "Alphabetic input",
    input: "PALLETABC",
  },
  {
    id: "PL-SN-04",
    name: "Alphanumeric input",
    input: "PALLET12345",
  },
  {
    id: "PL-SN-05",
    name: "Special characters",
    input: "PALLET-123_ABC",
  },
  {
    id: "PL-SN-06",
    name: "Whitespace-only input",
    input: "     ",
  },
  {
    id: "PL-SN-07",
    name: "Leading and trailing spaces",
    input: "  PALLET123  ",
  },
  {
    id: "PL-SN-08",
    name: "Long Serial Number",
    input: "P".repeat(100),
  },
  {
    id: "PL-SN-09",
    name: "Clear entered Serial Number",
    input: "PALLET-CLEAR-123",
  },
];

for (const scenario of scenarios) {
/**
 * Test ID: Each scenario's original ID appears in its generated title and source data
 * Role: Admin
 * Module: Pallet
 * Objective: Exercise each generated case using its scenario data while preserving the original ID, role, inputs, and assertions.
 * Steps: Apply each scenario data record's role, identifier, description, and inputs to the shared test flow.
 * Expected Result: Each generated case satisfies the assertions for its declared scenario data; an intercepted request does not imply persistence.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
  test(`Admin - ${scenario.id} - ${scenario.name}`, async ({ page }) => {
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

    // 2. Open Pallet creation form
    const dialog = await openAddAssetForm(page);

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

    // 3. Locate identifier fields
    const textboxes = dialog.getByRole("textbox");

    await expect(textboxes).toHaveCount(4);

    const serialNumber = textboxes.nth(0);
    const barcodeNumber = textboxes.nth(1);

    await expect(serialNumber).toBeVisible();
    await expect(serialNumber).toBeEditable();
    await expect(serialNumber).toHaveValue("");

    console.log(`\n========== ${scenario.id} ==========`);

    console.log("Scenario:", scenario.name);

    // 4. Inspect input restrictions
    const inputAttributes = await serialNumber.evaluate(
      (element: HTMLInputElement) => ({
        maxLength: element.maxLength,
        minLength: element.minLength,
        required: element.required,
        pattern: element.getAttribute("pattern"),
        type: element.type,
      }),
    );

    console.log("Input attributes:", inputAttributes);

    // 5. Enter scenario value
    if (scenario.id !== "PL-SN-01") {
      await serialNumber.fill(scenario.input);
    }

    const valueAfterFill = await serialNumber.inputValue();

    // 6. Clear field for PL-SN-09
    if (scenario.id === "PL-SN-09") {
      await serialNumber.clear();

      await expect(serialNumber).toHaveValue("");
    }

    // 7. Trigger blur validation
    await serialNumber.blur();

    const finalValue = await serialNumber.inputValue();

    // 8. Inspect native input validity
    const validity = await serialNumber.evaluate(
      (element: HTMLInputElement) => ({
        valid: element.validity.valid,
        valueMissing: element.validity.valueMissing,
        tooLong: element.validity.tooLong,
        tooShort: element.validity.tooShort,
        patternMismatch: element.validity.patternMismatch,
        validationMessage: element.validationMessage,
        ariaInvalid: element.getAttribute("aria-invalid"),
      }),
    );

    // 9. Inspect validation feedback
    const validationMessages = await dialog
      .locator('[role="alert"], [data-error], .text-red-500, .text-destructive')
      .allTextContents();

    const expectedInput = scenario.id === "PL-SN-09" ? "" : scenario.input;

    // 10. Classify observed input behavior
    let behavior: string;

    if (finalValue === expectedInput) {
      behavior = "PRESERVED";
    } else if (finalValue === expectedInput.trim()) {
      behavior = "TRIMMED";
    } else if (finalValue === "") {
      behavior = "CLEARED_OR_REJECTED";
    } else {
      behavior = "MODIFIED";
    }

    // 11. Ensure other identifier remains unaffected
    await expect(barcodeNumber).toHaveValue("");

    if (scenario.id === "PL-SN-01" || scenario.id === "PL-SN-09") {
      await expect(serialNumber).toHaveValue("");
    }

    // 12. Inspect Create Pallet state
    const createButton = dialog.getByRole("button", {
      name: "Create Pallet",
      exact: true,
    });

    await expect(createButton).toBeVisible();

    // 13. Print scenario summary
    console.log("\n========== SERIAL NUMBER VALIDATION SUMMARY ==========");

    console.table([
      {
        testId: scenario.id,
        scenario: scenario.name,
        input: JSON.stringify(scenario.input),
        inputLength: scenario.input.length,
        valueAfterFill: JSON.stringify(valueAfterFill),
        finalValue: JSON.stringify(finalValue),
        finalLength: finalValue.length,
        behavior,
        nativeValid: validity.valid,
        ariaInvalid: validity.ariaInvalid,
        createButtonEnabled: await createButton.isEnabled(),
      },
    ]);

    console.log("Native validity:", validity);

    console.log("Validation messages:", validationMessages);

    // 14. Capture evidence
    await page.screenshot({
      path: test.info().outputPath(`${scenario.id}-serial-number.png`),
      fullPage: true,
    });

    // 15. Cancel without saving
    await dialog
      .getByRole("button", {
        name: "Cancel",
        exact: true,
      })
      .click();

    await expect(dialog).not.toBeVisible();

    // 16. Verify no creation request
    const creationRequests = blockedWrites.filter(
      (request) => request === "POST /api/proxy/assets",
    );

    expect(creationRequests).toHaveLength(0);

    console.log("Blocked writes:", blockedWrites);

    console.log(`\n${scenario.id} execution: COMPLETED`);
  });
}
