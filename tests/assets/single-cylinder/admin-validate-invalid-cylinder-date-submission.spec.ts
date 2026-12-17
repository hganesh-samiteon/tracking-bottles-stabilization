import { test, expect } from "@playwright/test";
import {
  convertToApiDate,
  fillSingleCylinderForm,
} from "../../../helpers/cylinder-form.helper";
test.use({
  serviceWorkers: "block",
});

const invalidCylinderDateCases = [
  {
    id: "SC-DT-15",
    scenario: "Latest Test before Manufacture",
    manufacture: "01/15/2020",
    latest: "01/15/2019",
    retest: "01/15/2030",
  },
  {
    id: "SC-DT-16",
    scenario: "Retest before Latest Test",
    manufacture: "01/15/2020",
    latest: "01/15/2025",
    retest: "01/15/2024",
  },
  {
    id: "SC-DT-17",
    scenario: "Retest equals Latest Test",
    manufacture: "01/15/2020",
    latest: "01/15/2025",
    retest: "01/15/2025",
  },
  {
    id: "SC-DT-18",
    scenario: "Retest before Manufacture",
    manufacture: "01/15/2020",
    latest: "01/15/2025",
    retest: "01/15/2019",
  },
];
for (const scenario of invalidCylinderDateCases) {
/**
 * Test ID: Each scenario's original ID appears in its generated title and source data
 * Role: Admin
 * Module: Single Cylinder
 * Objective: Exercise each generated case using its scenario data while preserving the original ID, role, inputs, and assertions.
 * Steps: Apply each scenario data record's role, identifier, description, and inputs to the shared test flow.
 * Expected Result: Each generated case satisfies the assertions for its declared scenario data; an intercepted request does not imply persistence.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
  test(`Admin - validate invalid Cylinder date submission - ${scenario.scenario}`, async ({
    page,
  }) => {
    const creationRequests: Record<string, unknown>[] = [];

    // 1. Intercept and block all write requests
    await page.context().route("**/*", async (route) => {
      const request = route.request();
      const method = request.method();
      const url = new URL(request.url());

      if (url.pathname === "/api/proxy/assets" && method === "POST") {
        try {
          creationRequests.push(request.postDataJSON());
        } finally {
          await route.abort("blockedbyclient");
        }

        return;
      }

      if (["GET", "HEAD", "OPTIONS"].includes(method)) {
        await route.continue();
        return;
      }

      await route.abort("blockedbyclient");
    });

    // 2. Populate the complete form
    const { dialog } = await fillSingleCylinderForm(page);

    const dateInputs = dialog.getByPlaceholder("MM/DD/YYYY");

    await expect(dateInputs).toHaveCount(3);

    // 3. Enter invalid date combination
    const dates = [scenario.manufacture, scenario.latest, scenario.retest];

    for (const [index, value] of dates.entries()) {
      const input = dateInputs.nth(index);

      await input.fill(value);
      await input.blur();
    }

    // Verify all dates after dependent fields settle
    for (const [index, value] of dates.entries()) {
      await expect(dateInputs.nth(index)).toHaveValue(value);
    }

    console.log(`\n========== ${scenario.id} ==========`);

    console.log("Scenario:", scenario.scenario);

    console.table({
      manufactureDate: scenario.manufacture,
      latestTestDate: scenario.latest,
      retestDueDate: scenario.retest,
    });

    // 4. Capture form state before submission
    const beforeMessages = (await dialog.innerText())
      .split("\n")
      .map((text) => text.trim())
      .filter(Boolean);

    const createButton = dialog.getByRole("button", {
      name: "Create Cylinder",
      exact: true,
    });

    const buttonEnabled = await createButton.isEnabled();

    const requestCountBefore = creationRequests.length;

    // 5. Attempt submission
    if (buttonEnabled) {
      await createButton.click();

      // Temporary observation window
      await page.waitForTimeout(2000);
    } else {
      console.log("Submission prevented by disabled button");
    }

    // 6. Collect validation messages
    const afterMessages = (await dialog.innerText())
      .split("\n")
      .map((text) => text.trim())
      .filter(Boolean);

    const newMessages = afterMessages.filter(
      (message) => !beforeMessages.includes(message),
    );

    const notifications = await page
      .locator('[role="alert"], ' + '[role="status"], ' + "[data-sonner-toast]")
      .allTextContents();

    console.log("\n========== VALIDATION MESSAGES ==========");

    console.log(newMessages);

    console.log("\n========== NOTIFICATIONS ==========");

    console.log(notifications);

    // 7. Inspect creation requests
    const submissionRequests = creationRequests.slice(requestCountBefore);

    console.log("\n========== CAPTURED PAYLOADS ==========");

    console.log(JSON.stringify(submissionRequests, null, 2));

    // 8. Compare visible dates against payload
    if (submissionRequests.length > 0) {
      const payload = submissionRequests[0];

      const comparisons = [
        {
          field: "Manufacture Date",
          expected: convertToApiDate(scenario.manufacture),
          actual: payload.mfgDate,
        },
        {
          field: "Latest Test Date",
          expected: convertToApiDate(scenario.latest),
          actual: payload.lastTestDate,
        },
        {
          field: "Retest Due Date",
          expected: convertToApiDate(scenario.retest),
          actual: payload.retestDate,
        },
      ].map((item) => ({
        ...item,
        matches: item.expected === item.actual,
      }));

      console.log("\n========== DATE PAYLOAD COMPARISON ==========");

      console.table(comparisons);
    }

    // 9. Print summary
    console.log("\n========== INVALID DATE SUBMISSION SUMMARY ==========");

    console.table([
      {
        testId: scenario.id,
        scenario: scenario.scenario,
        createButtonEnabled: buttonEnabled,
        creationRequests: submissionRequests.length,
        validationMessages: newMessages.join(" | "),
        notifications: notifications.join(" | "),
        submissionPrevented: submissionRequests.length === 0,
      },
    ]);

    // 10. Capture evidence
    await page.screenshot({
      path: test
        .info()
        .outputPath(`${scenario.id}-invalid-date-submission.png`),
      fullPage: true,
    });

    // 11. Validate submission prevention
    await expect(dialog).toBeVisible();

    expect
      .soft(
        submissionRequests.length,
        `Creation should be prevented: ${scenario.scenario}`,
      )
      .toBe(0);

    // 12. Cancel without saving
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
