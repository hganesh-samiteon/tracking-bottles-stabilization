import { test, expect } from "@playwright/test";

import { openAddAssetForm } from "../../../helpers/cylinder-form.helper";

test.use({
  serviceWorkers: "block",
});

const scenarios = [
  {
    id: "PL-BC-01",
    name: "Initial empty value",
    input: "",
  },
  {
    id: "PL-BC-02",
    name: "Numeric barcode",
    input: "1234567890",
  },
  {
    id: "PL-BC-03",
    name: "Alphabetic barcode",
    input: "PALLETABC",
  },
  {
    id: "PL-BC-04",
    name: "Alphanumeric barcode",
    input: "PALLET123456",
  },
  {
    id: "PL-BC-05",
    name: "Special characters",
    input: "PAL-12_ABC",
  },
  {
    id: "PL-BC-06",
    name: "Whitespace-only input",
    input: "     ",
  },
  {
    id: "PL-BC-07",
    name: "Leading and trailing spaces",
    input: "  PALLET12  ",
  },
  {
    id: "PL-BC-08",
    name: "Below maximum length",
    input: "12345678901234",
  },
  {
    id: "PL-BC-09",
    name: "Exact maximum length",
    input: "123456789012345",
  },
  {
    id: "PL-BC-10",
    name: "Above maximum length",
    input: "1234567890123456",
  },
  {
    id: "PL-BC-11",
    name: "Extremely long barcode",
    input: "1234567890".repeat(10),
  },
  {
    id: "PL-BC-12",
    name: "Clear entered barcode",
    input: "PALLET123",
  },
];

const boundaryTests = ["PL-BC-08", "PL-BC-09", "PL-BC-10", "PL-BC-11"];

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

    await expect(barcodeNumber).toBeVisible();
    await expect(barcodeNumber).toBeEditable();
    await expect(barcodeNumber).toHaveValue("");

    console.log(`\n========== ${scenario.id} ==========`);

    console.log("Scenario:", scenario.name);

    // 4. Inspect barcode restrictions
    const attributes = await barcodeNumber.evaluate(
      (element: HTMLInputElement) => ({
        maxLength: element.maxLength,
        minLength: element.minLength,
        required: element.required,
        pattern: element.getAttribute("pattern"),
        type: element.type,
      }),
    );

    console.log("Input attributes:", attributes);

    await expect(barcodeNumber).toHaveAttribute("maxlength", "15");

    // 5. Enter scenario input
    const isBoundaryTest = boundaryTests.includes(scenario.id);

    if (isBoundaryTest) {
      await barcodeNumber.pressSequentially(scenario.input);
    } else if (scenario.id !== "PL-BC-01") {
      await barcodeNumber.fill(scenario.input);
    }

    const valueAfterEntry = await barcodeNumber.inputValue();

    // 6. Clear input for PL-BC-12
    if (scenario.id === "PL-BC-12") {
      await barcodeNumber.clear();

      await expect(barcodeNumber).toHaveValue("");
    }

    // 7. Trigger blur validation
    await barcodeNumber.blur();

    const finalValue = await barcodeNumber.inputValue();

    // 8. Validate maximum length
    expect(
      finalValue.length,
      "Barcode must not exceed 15 characters",
    ).toBeLessThanOrEqual(15);

    // 9. Verify exact boundary behavior
    if (isBoundaryTest) {
      const expectedValue = scenario.input.slice(0, 15);

      await expect(
        barcodeNumber,
        "Barcode must respect maximum length",
      ).toHaveValue(expectedValue);
    }

    if (scenario.id === "PL-BC-01" || scenario.id === "PL-BC-12") {
      await expect(barcodeNumber).toHaveValue("");
    }

    // 10. Inspect native validity
    const validity = await barcodeNumber.evaluate(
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

    // 11. Classify observed behavior
    const expectedInput = scenario.id === "PL-BC-12" ? "" : scenario.input;

    let behavior: string;

    if (finalValue === expectedInput) {
      behavior = "PRESERVED";
    } else if (finalValue === expectedInput.trim()) {
      behavior = "TRIMMED";
    } else if (
      expectedInput.length > 15 &&
      finalValue === expectedInput.slice(0, 15)
    ) {
      behavior = "MAX_LENGTH_ENFORCED";
    } else if (finalValue === "") {
      behavior = "CLEARED_OR_REJECTED";
    } else {
      behavior = "MODIFIED";
    }

    // 12. Verify Serial Number remains unaffected
    await expect(serialNumber).toHaveValue("");

    // 13. Inspect validation feedback
    const validationMessages = await dialog
      .locator('[role="alert"], [data-error], .text-red-500, .text-destructive')
      .allTextContents();

    const createButton = dialog.getByRole("button", {
      name: "Create Pallet",
      exact: true,
    });

    await expect(createButton).toBeVisible();

    // 14. Print execution summary
    console.log("\n========== BARCODE VALIDATION SUMMARY ==========");

    console.table([
      {
        testId: scenario.id,
        scenario: scenario.name,
        input: JSON.stringify(scenario.input),
        inputLength: scenario.input.length,
        valueAfterEntry: JSON.stringify(valueAfterEntry),
        finalValue: JSON.stringify(finalValue),
        finalLength: finalValue.length,
        maxLength: attributes.maxLength,
        behavior,
        nativeValid: validity.valid,
        ariaInvalid: validity.ariaInvalid,
        createButtonEnabled: await createButton.isEnabled(),
      },
    ]);

    console.log("Native validity:", validity);

    console.log("Validation messages:", validationMessages);

    // 15. Capture evidence
    await page.screenshot({
      path: test.info().outputPath(`${scenario.id}-barcode-number.png`),
      fullPage: true,
    });

    // 16. Cancel without saving
    await dialog
      .getByRole("button", {
        name: "Cancel",
        exact: true,
      })
      .click();

    await expect(dialog).not.toBeVisible();

    // 17. Verify no creation request
    const creationRequests = blockedWrites.filter(
      (request) => request === "POST /api/proxy/assets",
    );

    expect(creationRequests).toHaveLength(0);

    console.log("Blocked writes:", blockedWrites);

    console.log(`\n${scenario.id} execution: COMPLETED`);
  });
}
