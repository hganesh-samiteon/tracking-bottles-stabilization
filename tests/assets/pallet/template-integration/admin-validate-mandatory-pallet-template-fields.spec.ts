import { test, expect } from "@playwright/test";

import {
  fillPalletTemplateForm,
  type PalletTemplateMandatoryField,
} from "../../../../helpers/pallet-form.helper";

test.use({
  serviceWorkers: "block",
});

const scenarios: {
  id: string;
  name: string;
  skipFields: PalletTemplateMandatoryField[];
}[] = [
  {
    id: "PL-AT-MF-01",
    name: "All mandatory fields empty",
    skipFields: ["templateName", "assetType", "manufacturer"],
  },
  {
    id: "PL-AT-MF-02",
    name: "Missing Template Name",
    skipFields: ["templateName"],
  },
  {
    id: "PL-AT-MF-03",
    name: "Missing Asset Type",
    skipFields: ["assetType"],
  },
  {
    id: "PL-AT-MF-04",
    name: "Missing Manufacturer",
    skipFields: ["manufacturer"],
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
    const blockedWrites: {
      method: string;
      endpoint: string;
      payload: unknown;
    }[] = [];

    // 1. Intercept and prevent all write requests
    await page.context().route("**/*", async (route) => {
      const request = route.request();
      const method = request.method();
      const url = new URL(request.url());

      if (["GET", "HEAD", "OPTIONS"].includes(method)) {
        await route.continue();
        return;
      }

      let payload: unknown;

      try {
        payload = request.postDataJSON();
      } catch {
        payload = request.postData();
      }

      blockedWrites.push({
        method,
        endpoint: url.pathname,
        payload,
      });

      await route.abort("blockedbyclient");
    });

    console.log(`\n========== ${scenario.id} ==========`);

    console.log("Scenario:", scenario.name);
    console.log("Missing fields:", scenario.skipFields);

    // 2. Populate Template form
    const { dialog, templateData, templateName, dropdowns } =
      await fillPalletTemplateForm(page, {
        skipFields: scenario.skipFields,
      });

    // 3. Verify Template Name state
    if (scenario.skipFields.includes("templateName")) {
      await expect(templateName).toHaveValue("");
    } else {
      await expect(templateName).toHaveValue(templateData.name);
    }

    // 4. Verify dropdown states
    const dropdownCases = [
      {
        field: "assetType",
        index: 0,
        placeholder: "Select asset type",
        expected: templateData.assetType,
      },
      {
        field: "manufacturer",
        index: 1,
        placeholder: "Select manufacturer",
        expected: templateData.manufacturer,
      },
    ] as const;

    for (const item of dropdownCases) {
      const dropdown = dropdowns.nth(item.index);

      const skipped = scenario.skipFields.includes(item.field);

      const expectedValue = skipped ? item.placeholder : item.expected;

      expect(expectedValue).not.toBe("");

      const escaped = expectedValue.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      await expect(dropdown).toHaveText(
        new RegExp(`^\\s*${escaped}\\s*▼?\\s*$`),
      );
    }

    // 5. Print initial form state
    console.log("\n========== TEMPLATE FORM STATE ==========");

    console.table({
      templateName: await templateName.inputValue(),
      assetType: await dropdowns.nth(0).innerText(),
      manufacturer: await dropdowns.nth(1).innerText(),
    });

    // 6. Locate Create Asset Template button
    const createButton = dialog.getByRole("button", {
      name: "Create Asset Template",
      exact: true,
    });

    await expect(createButton).toBeVisible();

    const createButtonEnabled = await createButton.isEnabled();

    expect(blockedWrites).toHaveLength(0);

    // 7. Capture evidence before submission
    await page.screenshot({
      path: test.info().outputPath(`${scenario.id}-before-submission.png`),
      fullPage: true,
    });

    // 8. Attempt invalid Template creation
    if (createButtonEnabled) {
      console.log("Attempting Template creation...");

      await createButton.click();

      // Bounded observation window for negative testing
      await page.waitForTimeout(2000);
    } else {
      console.log("Create Asset Template button is disabled");
    }

    // 9. Inspect validation messages
    const validationMessages = await dialog
      .locator('[role="alert"], [data-error], .text-red-500, .text-destructive')
      .allTextContents();

    const notifications = await page
      .locator('[data-sonner-toast], [role="status"], [role="alert"]')
      .allTextContents();

    // 10. Verify Template form remains open
    const templateHeading = dialog.getByRole("heading", {
      name: "Create Asset Template",
      exact: true,
    });

    const templateFormRemainsOpen = await templateHeading.isVisible();

    // 11. Inspect blocked requests
    console.log("\n========== BLOCKED WRITE REQUESTS ==========");

    console.log(JSON.stringify(blockedWrites, null, 2));

    // 12. Print final summary
    console.log("\n========== TEMPLATE VALIDATION SUMMARY ==========");

    console.table([
      {
        testId: scenario.id,
        scenario: scenario.name,
        missingFields: scenario.skipFields.join(", "),
        createButtonEnabled,
        blockedWriteCount: blockedWrites.length,
        validationMessages:
          validationMessages.filter(Boolean).join(" | ") || "(none captured)",
        notifications:
          notifications.filter(Boolean).join(" | ") || "(none captured)",
        templateFormRemainsOpen,
        submissionPrevented: blockedWrites.length === 0,
      },
    ]);

    // 13. Capture final evidence
    await page.screenshot({
      path: test.info().outputPath(`${scenario.id}-after-submission.png`),
      fullPage: true,
    });

    // 14. Assert invalid submission is prevented
    await expect
      .soft(
        templateHeading,
        "Invalid submission must not close the Template form",
      )
      .toBeVisible();

    expect
      .soft(
        blockedWrites,
        "Incomplete Template must not generate write requests",
      )
      .toHaveLength(0);

    // 15. Verify final request state
    expect(blockedWrites).toHaveLength(0);

    // 16. Leave dialog cleanup to Playwright's
    // automatic per-test browser context teardown.

    console.log("Template submission prevented successfully");

    console.log("No database modification performed");

    console.log(`\n${scenario.id} execution: COMPLETED`);

    // 16. Cancel Pallet form
    if (await dialog.isVisible()) {
      await dialog
        .getByRole("button", {
          name: "Cancel",
          exact: true,
        })
        .click();
    }

    await expect(dialog).not.toBeVisible();

    expect(blockedWrites).toHaveLength(0);

    console.log(`\n${scenario.id} execution: COMPLETED`);
  });
}
