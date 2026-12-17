import { test, expect } from "@playwright/test";

import { openAddAssetForm } from "../../../helpers/cylinder-form.helper";

test.use({
  serviceWorkers: "block",
});

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Pallet
 * Objective: Verify validate empty Pallet form submission using the explicit actions and assertions in this test.
 * Steps: Follow the validate empty Pallet form submission flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - validate empty Pallet form submission", async ({ page }) => {
  const capturedPayloads: unknown[] = [];
  const blockedWrites: string[] = [];

  // 1. Intercept and block write requests
  await page.context().route("**/*", async (route) => {
    const request = route.request();
    const method = request.method();
    const url = new URL(request.url());

    if (["GET", "HEAD", "OPTIONS"].includes(method)) {
      await route.continue();
      return;
    }

    blockedWrites.push(`${method} ${url.pathname}`);

    if (method === "POST" && url.pathname === "/api/proxy/assets") {
      try {
        capturedPayloads.push(request.postDataJSON());
      } catch {
        capturedPayloads.push(request.postData());
      }
    }

    await route.abort("blockedbyclient");
  });

  // 2. Open Add Asset form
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

  console.log("\n========== PL-02 ==========");

  // 3. Validate empty textbox fields
  const textboxes = dialog.getByRole("textbox");

  await expect(textboxes).toHaveCount(4);

  const serialNumber = textboxes.nth(0);
  const barcodeNumber = textboxes.nth(1);
  const ownership = textboxes.nth(2);
  const description = textboxes.nth(3);

  await expect(serialNumber).toHaveValue("");

  await expect(barcodeNumber).toHaveValue("");

  await expect(description).toHaveValue("");

  await expect(ownership).toHaveValue("Company");

  await expect(ownership).not.toBeEditable();

  // 4. Verify mandatory dropdowns are unselected
  const dropdowns = dialog.getByRole("combobox");

  await expect(dropdowns).toHaveCount(4);

  await expect(dropdowns.nth(1)).toHaveText(/^Select branch\s*▼?\s*$/i);

  await expect(dropdowns.nth(2)).toHaveText(/^Select asset type\s*▼?\s*$/i);

  await expect(dropdowns.nth(3)).toHaveText(/^Select manufacturer\s*▼?\s*$/i);

  // 5. Inspect mandatory field indicators
  const requiredIndicators = await dialog
    .locator("label")
    .evaluateAll((elements) =>
      elements
        .map((element) => element.textContent?.trim())
        .filter((text) => text?.includes("*")),
    );

  console.log("\n========== MANDATORY FIELD INDICATORS ==========");

  console.log(requiredIndicators);

  // 6. Inspect Create Pallet button
  const createButton = dialog.getByRole("button", {
    name: "Create Pallet",
    exact: true,
  });

  await expect(createButton).toBeVisible();

  const createButtonEnabled = await createButton.isEnabled();

  console.log("\n========== INITIAL FORM STATE ==========");

  console.table([
    {
      serialNumber: await serialNumber.inputValue(),
      barcodeNumber: await barcodeNumber.inputValue(),
      branch: await dropdowns.nth(1).innerText(),
      assetType: await dropdowns.nth(2).innerText(),
      manufacturer: await dropdowns.nth(3).innerText(),
      ownership: await ownership.inputValue(),
      createButtonEnabled,
    },
  ]);

  // 7. Capture initial evidence
  await page.screenshot({
    path: test.info().outputPath("PL-02-before-empty-submission.png"),
    fullPage: true,
  });

  // 8. Attempt empty form submission
  if (createButtonEnabled) {
    console.log("\nAttempting empty Pallet submission...");

    await createButton.click();

    // Temporary observation window for validation
    // feedback and unexpected network requests.
    await page.waitForTimeout(2000);
  } else {
    console.log("Create Pallet button is disabled. Submission prevented.");
  }

  // 9. Inspect validation feedback
  const validationMessages = await dialog
    .locator('[role="alert"], [data-error], .text-red-500, .text-destructive')
    .allTextContents();

  const notifications = await page
    .locator('[data-sonner-toast], [role="status"], [role="alert"]')
    .allTextContents();

  console.log("\n========== VALIDATION MESSAGES ==========");

  console.log(validationMessages);

  console.log("\n========== NOTIFICATIONS ==========");

  console.log(notifications);

  // 10. Inspect captured creation requests
  console.log("\n========== CAPTURED PALLET PAYLOADS ==========");

  console.log(JSON.stringify(capturedPayloads, null, 2));

  // 11. Capture final form state
  console.log("\n========== FORM AFTER SUBMISSION ==========");

  if (await dialog.isVisible()) {
    console.log(await dialog.ariaSnapshot());
  }

  // 12. Print execution summary
  console.log("\n========== PL-02 FINAL SUMMARY ==========");

  console.table([
    {
      testId: "PL-02",
      createButtonEnabled,
      creationRequests: capturedPayloads.length,
      validationMessages: validationMessages.join(" | ") || "(none captured)",
      notifications: notifications.join(" | ") || "(none captured)",
      dialogRemainsOpen: await dialog.isVisible(),
      submissionPrevented: capturedPayloads.length === 0,
    },
  ]);

  // 13. Capture evidence
  await page.screenshot({
    path: test.info().outputPath("PL-02-after-empty-submission.png"),
    fullPage: true,
  });

  // 14. Verify empty submission was prevented
  await expect
    .soft(dialog, "Pallet form must remain open after invalid submission")
    .toBeVisible();

  expect
    .soft(
      capturedPayloads.length,
      "Empty Pallet form must not generate a creation request",
    )
    .toBe(0);

  // 15. Close without saving
  if (await dialog.isVisible()) {
    await dialog
      .getByRole("button", {
        name: "Cancel",
        exact: true,
      })
      .click();

    await expect(dialog).not.toBeVisible();
  }

  console.log("Blocked write requests:", blockedWrites);

  console.log("\nPL-02 execution: COMPLETED");
});
