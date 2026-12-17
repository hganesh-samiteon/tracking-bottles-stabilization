import { test, expect } from "@playwright/test";
import {
  fillSingleCylinderForm,
} from "../../../helpers/cylinder-form.helper";
test.use({
  serviceWorkers: "block",
});

const untouchedDateCases = [
  {
    id: "SC-DT-07",
    field: "Manufacture Date",
    skipDate: "manufacture",
    index: 0,
    payloadKey: "mfgDate",
  },
  {
    id: "SC-DT-08",
    field: "Latest Test Date",
    skipDate: "latestTest",
    index: 1,
    payloadKey: "lastTestDate",
  },
  {
    id: "SC-DT-09",
    field: "Retest Due Date",
    skipDate: "retest",
    index: 2,
    payloadKey: "retestDate",
  },
] as const;

for (const scenario of untouchedDateCases) {
/**
 * Test ID: Each scenario's original ID appears in its generated title and source data
 * Role: Admin
 * Module: Single Cylinder
 * Objective: Exercise each generated case using its scenario data while preserving the original ID, role, inputs, and assertions.
 * Steps: Apply each scenario data record's role, identifier, description, and inputs to the shared test flow.
 * Expected Result: Each generated case satisfies the assertions for its declared scenario data; an intercepted request does not imply persistence.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
  test(`Admin - validate untouched Cylinder date - ${scenario.field}`, async ({
    page,
  }) => {
    const creationRequests: Record<string, unknown>[] = [];

    // 1. Intercept and block write requests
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

    // 2. Populate the form except one date
    const { dialog } = await fillSingleCylinderForm(page, {
      skipDate: scenario.skipDate,
    });

    const dateInputs = dialog.getByPlaceholder("MM/DD/YYYY");

    const missingDate = dateInputs.nth(scenario.index);

    // SC-DT-09: Retest Due Date is automatically populated.
    if (scenario.skipDate === "retest") {
      const manufactureDate = await dateInputs.nth(0).inputValue();
      const actualRetestDate = await missingDate.inputValue();

      console.log("\n========== SC-DT-09 ==========");

      console.table([
        {
          manufactureDate,
          manuallyEnteredRetest: false,
          actualRetestDate,
          autoPopulated: actualRetestDate !== "",
        },
      ]);

      // Verify automatic population for the current scenario
      await expect(missingDate).not.toHaveValue("");

      await page.screenshot({
        path: test.info().outputPath("SC-DT-09-automatic-retest-date.png"),
        fullPage: true,
      });

      await dialog
        .getByRole("button", {
          name: "Cancel",
          exact: true,
        })
        .click();

      await expect(dialog).not.toBeVisible();

      return;
    }

    // Manufacture and Latest Test Date must remain empty
    // for their respective mandatory validation scenarios.
    await expect(missingDate).toHaveValue("");

    console.log(`\n========== ${scenario.id} ==========`);

    console.log("Untouched field:", scenario.field);

    // 3. Record form state
    const beforeText = await dialog.innerText();

    const createButton = dialog.getByRole("button", {
      name: "Create Cylinder",
      exact: true,
    });

    const buttonEnabled = await createButton.isEnabled();

    const requestCountBefore = creationRequests.length;

    // 4. Attempt submission
    if (buttonEnabled) {
      await createButton.click();

      // Temporary observation window
      await page.waitForTimeout(2000);
    }

    // 5. Collect validation feedback
    const afterText = await dialog.innerText();

    const beforeLines = beforeText.split("\n").map((text) => text.trim());

    const newMessages = afterText
      .split("\n")
      .map((text) => text.trim())
      .filter((text) => text && !beforeLines.includes(text));

    const notifications = await page
      .locator('[role="alert"], ' + '[role="status"], ' + "[data-sonner-toast]")
      .allTextContents();

    // 6. Inspect captured payloads
    const submissionRequests = creationRequests.slice(requestCountBefore);

    console.log("\n========== CAPTURED PAYLOADS ==========");

    console.log(JSON.stringify(submissionRequests, null, 2));

    // 7. Print summary
    console.log("\n========== UNTOUCHED DATE SUMMARY ==========");

    console.table([
      {
        testId: scenario.id,
        field: scenario.field,
        uiValue: await missingDate.inputValue(),
        createButtonEnabled: buttonEnabled,
        creationRequests: submissionRequests.length,
        submittedDate:
          submissionRequests.length > 0
            ? (submissionRequests[0][scenario.payloadKey] ??
              "(missing or null)")
            : "(no request)",
        validationMessages: newMessages.join(" | "),
        notifications: notifications.join(" | "),
      },
    ]);

    // 8. Capture evidence
    await page.screenshot({
      path: test.info().outputPath(`${scenario.id}-untouched-date.png`),
      fullPage: true,
    });

    // 9. Assert submission prevention
    await expect(dialog).toBeVisible();

    expect
      .soft(
        submissionRequests.length,
        `Creation should be prevented without ${scenario.field}`,
      )
      .toBe(0);

    // 10. Cancel without saving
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
