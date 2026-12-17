import { test, expect } from "@playwright/test";

import {
  fillPalletForm,
  type PalletMandatoryField,
} from "../../../helpers/pallet-form.helper";

test.use({
  serviceWorkers: "block",
});

const scenarios: {
  id: string;
  field: string;
  skipField: PalletMandatoryField;
}[] = [
  {
    id: "PL-MF-01",
    field: "Pallet Serial Number",
    skipField: "serialNumber",
  },
  {
    id: "PL-MF-02",
    field: "Barcode Number",
    skipField: "barcodeNumber",
  },
  {
    id: "PL-MF-03",
    field: "Branch",
    skipField: "branch",
  },
  {
    id: "PL-MF-04",
    field: "Asset Type",
    skipField: "assetType",
  },
  {
    id: "PL-MF-05",
    field: "Manufacturer",
    skipField: "manufacturer",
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
  test(`Admin - ${scenario.id} - Missing ${scenario.field}`, async ({
    page,
  }) => {
    const capturedPayloads: unknown[] = [];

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

      if (method === "POST" && url.pathname === "/api/proxy/assets") {
        capturedPayloads.push(payload);
      }

      await route.abort("blockedbyclient");
    });

    // 2. Fill all fields except the target mandatory field
    const { dialog, palletData, serialNumber, barcodeNumber } =
      await fillPalletForm(page, {
        skipField: scenario.skipField,
      });

    console.log(`\n========== ${scenario.id} ==========`);

    console.log("Missing field:", scenario.field);

    // 3. Locate dropdowns
    const dropdowns = dialog.getByRole("combobox");

    await expect(dropdowns).toHaveCount(4);

    // 4. Verify the target field is actually missing
    switch (scenario.skipField) {
      case "serialNumber":
        await expect(serialNumber).toHaveValue("");
        break;

      case "barcodeNumber":
        await expect(barcodeNumber).toHaveValue("");
        break;

      case "branch":
        await expect(dropdowns.nth(1)).toHaveText(/^Select branch\s*▼?\s*$/i);
        break;

      case "assetType":
        await expect(dropdowns.nth(2)).toHaveText(
          /^Select asset type\s*▼?\s*$/i,
        );
        break;

      case "manufacturer":
        await expect(dropdowns.nth(3)).toHaveText(
          /^Select manufacturer\s*▼?\s*$/i,
        );
        break;
    }

    // 5. Verify other mandatory fields are populated
    if (scenario.skipField !== "serialNumber") {
      await expect(serialNumber).toHaveValue(palletData.serialNumber);
    }

    if (scenario.skipField !== "barcodeNumber") {
      await expect(barcodeNumber).toHaveValue(palletData.barcodeNumber);
    }

    const populatedDropdowns = [
      {
        field: "branch",
        index: 1,
        expected: palletData.branch,
      },
      {
        field: "assetType",
        index: 2,
        expected: palletData.assetType,
      },
      {
        field: "manufacturer",
        index: 3,
        expected: palletData.manufacturer,
      },
    ];

    for (const item of populatedDropdowns) {
      if (item.field === scenario.skipField) {
        continue;
      }

      expect(item.expected).not.toBe("");

      const actual = (await dropdowns.nth(item.index).innerText())
        .replace(/▼/g, "")
        .trim();

      expect(actual).toBe(item.expected);
    }

    // 6. Inspect actual form state
    const formState = {
      serialNumber: await serialNumber.inputValue(),
      barcodeNumber: await barcodeNumber.inputValue(),
      branch: await dropdowns.nth(1).innerText(),
      assetType: await dropdowns.nth(2).innerText(),
      manufacturer: await dropdowns.nth(3).innerText(),
    };

    console.log("\n========== FORM STATE ==========");

    console.table(formState);

    // 7. Locate Create Pallet button
    const createButton = dialog.getByRole("button", {
      name: "Create Pallet",
      exact: true,
    });

    await expect(createButton).toBeVisible();

    const createButtonEnabled = await createButton.isEnabled();

    expect(blockedWrites).toHaveLength(0);

    // 8. Capture evidence before submission
    await page.screenshot({
      path: test.info().outputPath(`${scenario.id}-before-submission.png`),
      fullPage: true,
    });

    // 9. Attempt creation
    if (createButtonEnabled) {
      await createButton.click();

      // Bounded observation window for negative testing
      await page.waitForTimeout(2000);
    } else {
      console.log("Create Pallet button is disabled");
    }

    // 10. Inspect validation messages
    const validationMessages = await dialog
      .locator('[role="alert"], [data-error], .text-red-500, .text-destructive')
      .allTextContents();

    const notifications = await page
      .locator('[data-sonner-toast], [role="status"], [role="alert"]')
      .allTextContents();

    // 11. Inspect intercepted payloads
    console.log("\n========== CAPTURED PAYLOADS ==========");

    console.log(JSON.stringify(capturedPayloads, null, 2));

    // 12. Print final validation summary
    console.log("\n========== MANDATORY FIELD SUMMARY ==========");

    console.table([
      {
        testId: scenario.id,
        missingField: scenario.field,
        createButtonEnabled,
        creationRequests: capturedPayloads.length,
        blockedWriteCount: blockedWrites.length,
        validationMessages:
          validationMessages.filter(Boolean).join(" | ") || "(none captured)",
        notifications:
          notifications.filter(Boolean).join(" | ") || "(none captured)",
        dialogRemainsOpen: await dialog.isVisible(),
        submissionPrevented: blockedWrites.length === 0,
      },
    ]);

    // 13. Capture evidence after submission
    await page.screenshot({
      path: test.info().outputPath(`${scenario.id}-after-submission.png`),
      fullPage: true,
    });

    // 14. Validate submission prevention
    await expect
      .soft(dialog, "Invalid submission must not close the Pallet form")
      .toBeVisible();

    expect
      .soft(
        capturedPayloads.length,
        `Missing ${scenario.field} must prevent Pallet creation`,
      )
      .toBe(0);

    // Also detect write attempts through unexpected endpoints
    expect
      .soft(blockedWrites, "No write request should be generated")
      .toHaveLength(0);

    console.log("Blocked writes:", JSON.stringify(blockedWrites, null, 2));

    // 15. Cancel without saving
    if (await dialog.isVisible()) {
      await dialog
        .getByRole("button", {
          name: "Cancel",
          exact: true,
        })
        .click();

      await expect(dialog).not.toBeVisible();
    }

    console.log(`\n${scenario.id} execution: COMPLETED`);
  });
}
