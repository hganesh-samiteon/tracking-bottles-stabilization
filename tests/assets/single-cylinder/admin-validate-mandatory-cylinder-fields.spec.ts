import { test, expect } from "@playwright/test";
import {
  fillSingleCylinderForm,
} from "../../../helpers/cylinder-form.helper";

test.use({
  serviceWorkers: "block",
});

const mandatoryCylinderFields = [
  {
    id: "SC-MF-01",
    field: "Serial Number",
    type: "textbox",
    index: 0,
  },
  {
    id: "SC-MF-02",
    field: "Barcode Number",
    type: "textbox",
    index: 1,
  },
  {
    id: "SC-MF-03",
    field: "Manufacture Date",
    type: "date",
    index: 0,
  },
  {
    id: "SC-MF-04",
    field: "Latest Test Date",
    type: "date",
    index: 1,
  },
  {
    id: "SC-MF-05",
    field: "Retest Due Date",
    type: "date",
    index: 2,
  },
];

for (const scenario of mandatoryCylinderFields) {
/**
 * Test ID: Each scenario's original ID appears in its generated title and source data
 * Role: Admin
 * Module: Single Cylinder
 * Objective: Exercise each generated case using its scenario data while preserving the original ID, role, inputs, and assertions.
 * Steps: Apply each scenario data record's role, identifier, description, and inputs to the shared test flow.
 * Expected Result: Each generated case satisfies the assertions for its declared scenario data; an intercepted request does not imply persistence.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
  test(`Admin - validate mandatory Cylinder field - ${scenario.field}`, async ({
    page,
  }) => {
    const creationRequests: unknown[] = [];

    // 1. Intercept and block all write requests
    await page.context().route("**/*", async (route) => {
      const request = route.request();
      const method = request.method();
      const url = new URL(request.url());

      if (url.pathname === "/api/proxy/assets" && method === "POST") {
        try {
          creationRequests.push(request.postDataJSON());
        } catch {
          creationRequests.push(request.postData());
        }

        await route.abort("blockedbyclient");
        return;
      }

      if (["GET", "HEAD", "OPTIONS"].includes(method)) {
        await route.continue();
        return;
      }

      await route.abort("blockedbyclient");
    });

    // 2. Populate a complete form
    const { dialog } = await fillSingleCylinderForm(page);

    console.log(`\n========== ${scenario.id} ==========`);

    console.log("Mandatory field:", scenario.field);

    // 3. Identify the mandatory field
    const field =
      scenario.type === "date"
        ? dialog.getByPlaceholder("MM/DD/YYYY").nth(scenario.index)
        : dialog.getByRole("textbox").nth(scenario.index);

    const originalValue = await field.inputValue();

    console.log("Original value:", originalValue);

    // 4. Clear only the selected field
    if (scenario.type === "date") {
      await field.click();

      await field.press("Control+A");
      await field.press("Backspace");

      console.log(
        "Date value after keyboard clearing:",
        await field.inputValue(),
      );

      await field.press("Tab");

      console.log("Date value after losing focus:", await field.inputValue());
    } else {
      await field.clear();
      await field.blur();
    }

    await expect(field).toHaveValue("");

    console.log("Field cleared: PASSED");

    // 5. Capture existing form messages
    const beforeMessages = (await dialog.innerText())
      .split("\n")
      .map((text) => text.trim())
      .filter(Boolean);

    const createButton = dialog.getByRole("button", {
      name: "Create Cylinder",
      exact: true,
    });

    const buttonEnabled = await createButton.isEnabled();

    console.log("Create button enabled:", buttonEnabled);

    const dateInputs = dialog.getByPlaceholder("MM/DD/YYYY");

    const dateValues = await dateInputs.evaluateAll((elements) =>
      elements.map((element) => (element as HTMLInputElement).value),
    );

    console.log("\n========== DATES BEFORE SUBMISSION ==========");

    console.table([
      {
        manufactureDate: dateValues[0],
        latestTestDate: dateValues[1],
        retestDueDate: dateValues[2],
      },
    ]);

    const requestCountBefore = creationRequests.length;

    // 6. Attempt submission if enabled
    if (buttonEnabled) {
      await createButton.click();

      // Temporary observation window
      await page.waitForTimeout(2000);
    } else {
      console.log("Submission prevented by disabled button");
    }

    // 7. Collect new validation messages
    const afterMessages = (await dialog.innerText())
      .split("\n")
      .map((text) => text.trim())
      .filter(Boolean);

    const newMessages = afterMessages.filter(
      (message) => !beforeMessages.includes(message),
    );

    console.log("\n========== VALIDATION MESSAGES ==========");

    console.log(newMessages);

    // 8. Inspect notification messages
    const notifications = await page
      .locator('[role="alert"], ' + '[role="status"], ' + "[data-sonner-toast]")
      .allTextContents();

    console.log("\n========== NOTIFICATIONS ==========");

    console.log(notifications);

    // 9. Inspect field validation state
    const fieldValidation = await field.evaluate((element) => {
      const input = element as HTMLInputElement;

      return {
        value: input.value,
        required: input.required,
        ariaInvalid: input.getAttribute("aria-invalid"),
        nativeValid: input.validity.valid,
        valueMissing: input.validity.valueMissing,
        validationMessage: input.validationMessage,
      };
    });

    console.log("\n========== FIELD VALIDATION ==========");

    console.table([fieldValidation]);

    // 10. Check whether creation was attempted
    const submissionRequests = creationRequests.slice(requestCountBefore);

    console.log("\n========== CREATION REQUESTS ==========");

    console.log("Request count:", submissionRequests.length);

    if (submissionRequests.length > 0) {
      console.warn("Creation request generated despite missing field");

      console.log(JSON.stringify(submissionRequests, null, 2));
    }

    // 11. Capture evidence
    await page.screenshot({
      path: test.info().outputPath(`${scenario.id}-mandatory-validation.png`),
      fullPage: true,
    });

    // 12. Print test summary
    console.log("\n========== MANDATORY FIELD SUMMARY ==========");

    console.table([
      {
        testId: scenario.id,
        field: scenario.field,
        fieldCleared: true,
        createButtonEnabled: buttonEnabled,
        creationRequests: submissionRequests.length,
        newMessages: newMessages.join(" | "),
        ariaInvalid: fieldValidation.ariaInvalid,
        nativeValid: fieldValidation.nativeValid,
      },
    ]);

    // 13. Validate submission prevention
    await expect(dialog).toBeVisible();

    expect
      .soft(
        submissionRequests.length,
        `Creation request should not be generated without ${scenario.field}`,
      )
      .toBe(0);

    // 14. Cancel without saving
    await dialog
      .getByRole("button", {
        name: "Cancel",
        exact: true,
      })
      .click();

    await expect(dialog).not.toBeVisible();

    console.log(`${scenario.id} investigation: COMPLETED`);
  });
}
