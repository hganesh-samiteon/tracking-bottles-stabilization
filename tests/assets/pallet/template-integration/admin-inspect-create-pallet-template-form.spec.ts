import { test, expect } from "@playwright/test";

import { openPalletForm } from "../../../../helpers/pallet-form.helper";

test.use({
  serviceWorkers: "block",
});

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Pallet
 * Objective: Verify inspect Create Pallet Template form using the explicit actions and assertions in this test.
 * Steps: Follow the inspect Create Pallet Template form flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - inspect Create Pallet Template form", async ({ page }) => {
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
  const palletDialog = await openPalletForm(page);

  console.log("\n========== PL-AT-02 ==========");

  // 3. Locate Create Asset Template button
  const createTemplateButton = palletDialog.getByRole("button", {
    name: "Create asset template",
    exact: true,
  });

  await expect(createTemplateButton).toBeVisible();

  await expect(createTemplateButton).toBeEnabled();

  await createTemplateButton.click();

  // 4. Verify Template form navigation
  const templateDialog = page.getByRole("dialog").filter({
    has: page.getByRole("heading", {
      name: "Create Asset Template",
      exact: true,
    }),
  });

  await expect(templateDialog).toBeVisible();

  await expect(
    templateDialog.getByRole("heading", {
      name: "Create Asset Template",
      exact: true,
    }),
  ).toBeVisible();

  console.log("PL-AT-02: Template navigation PASSED");

  console.log("\n========== PL-AT-03 ==========");

  // 5. Inspect creation mode
  const palletRadio = templateDialog.getByRole("radio", {
    name: "Pallet",
    exact: true,
  });

  await expect(palletRadio).toBeChecked();

  console.log("Pallet creation mode retained");

  // 6. Inspect heading
  console.log("\n========== TEMPLATE FORM HEADING ==========");

  console.log(await templateDialog.getByRole("heading").allTextContents());

  // 7. Inspect textbox fields
  const textboxes = templateDialog.getByRole("textbox");

  const textboxDetails = await textboxes.evaluateAll((elements) =>
    elements.map((element, index) => {
      const input = element as HTMLInputElement | HTMLTextAreaElement;

      return {
        index,
        tag: input.tagName,
        type: input.getAttribute("type"),
        placeholder: input.getAttribute("placeholder"),
        value: input.value,
        readOnly: input.readOnly,
        disabled: input.disabled,
        required: input.required,
        maxLength: input.maxLength,
      };
    }),
  );

  console.log("\n========== TEMPLATE TEXTBOX FIELDS ==========");

  console.table(textboxDetails);

  // 8. Inspect dropdown fields
  const dropdowns = templateDialog.getByRole("combobox");

  const dropdownDetails = await dropdowns.evaluateAll((elements) =>
    elements.map((element, index) => ({
      index,
      text: element.textContent?.trim(),
      disabled:
        element.hasAttribute("disabled") ||
        element.getAttribute("aria-disabled") === "true",
      required: element.getAttribute("aria-required"),
    })),
  );

  console.log("\n========== TEMPLATE DROPDOWN FIELDS ==========");

  console.table(dropdownDetails);

  // 9. Inspect mandatory field indicators
  const mandatoryFields = await templateDialog
    .locator("label")
    .evaluateAll((elements) =>
      elements
        .map((element) => element.textContent?.trim())
        .filter((text) => text?.includes("*")),
    );

  console.log("\n========== MANDATORY TEMPLATE FIELDS ==========");

  console.log(mandatoryFields);

  // 10. Inspect date fields
  const dateFields = templateDialog.getByPlaceholder("MM/DD/YYYY");

  console.log("\n========== TEMPLATE DATE FIELDS ==========");

  console.log("Date field count:", await dateFields.count());

  // 11. Inspect checkboxes
  const checkboxes = templateDialog.getByRole("checkbox");

  console.log("\n========== TEMPLATE CHECKBOXES ==========");

  console.log("Checkbox count:", await checkboxes.count());

  // 12. Inspect form buttons
  const buttons = templateDialog.getByRole("button");

  const buttonDetails = await buttons.evaluateAll((elements) =>
    elements.map((element, index) => ({
      index,
      text: element.textContent?.trim(),
      ariaLabel: element.getAttribute("aria-label"),
      disabled:
        element.hasAttribute("disabled") ||
        element.getAttribute("aria-disabled") === "true",
    })),
  );

  console.log("\n========== TEMPLATE FORM BUTTONS ==========");

  console.table(buttonDetails);

  // 13. Inspect complete form snapshot
  console.log("\n========== TEMPLATE FORM SNAPSHOT ==========");

  console.log(await templateDialog.ariaSnapshot());

  // 14. Verify at least one input is available
  expect(
    await textboxes.count(),
    "Template form must contain input fields",
  ).toBeGreaterThan(0);

  // 15. Verify Cancel button
  const cancelButton = templateDialog.getByRole("button", {
    name: "Cancel",
    exact: true,
  });

  await expect(cancelButton).toBeVisible();

  await expect(cancelButton).toBeEnabled();

  // 16. Print inspection summary
  console.log("\n========== PL-AT-03 FINAL SUMMARY ==========");

  console.table([
    {
      palletSelected: await palletRadio.isChecked(),
      textboxes: await textboxes.count(),
      dropdowns: await dropdowns.count(),
      mandatoryIndicators: mandatoryFields.length,
      dateFields: await dateFields.count(),
      checkboxes: await checkboxes.count(),
      buttons: await buttons.count(),
      cancelEnabled: await cancelButton.isEnabled(),
    },
  ]);

  // 17. Capture evidence
  await page.screenshot({
    path: test.info().outputPath("PL-AT-03-pallet-template-form.png"),
    fullPage: true,
  });

  // 18. Attach inspection data
  await test.info().attach("PL-AT-03-template-form-inspection", {
    body: JSON.stringify(
      {
        textboxDetails,
        dropdownDetails,
        mandatoryFields,
        buttonDetails,
        dateFieldCount: await dateFields.count(),
        checkboxCount: await checkboxes.count(),
      },
      null,
      2,
    ),
    contentType: "application/json",
  });

  // 19. Cancel without saving
  await cancelButton.click();

  await expect(templateDialog).toBeHidden();

  // 20. Inspect destination after Cancel
  console.log("\n========== STATE AFTER CANCEL ==========");

  const createPalletDialog = page.getByRole("dialog").filter({
    has: page.getByRole("heading", {
      name: "Create Pallet",
      exact: true,
    }),
  });

  if (await createPalletDialog.isVisible()) {
    await expect(
      createPalletDialog.getByRole("heading", {
        name: "Create Pallet",
        exact: true,
      }),
    ).toBeVisible();

    console.log(await createPalletDialog.ariaSnapshot());

    const palletCancel = createPalletDialog.getByRole("button", {
      name: "Cancel",
      exact: true,
    });

    await expect(palletCancel).toBeVisible();
    await expect(palletCancel).toBeEnabled();
    await palletCancel.click();

    await expect(createPalletDialog).toBeHidden();
  } else {
    console.log("Create Pallet dialog already closed");
    await expect(createPalletDialog).toBeHidden();
  }

  await expect(templateDialog).toBeHidden();
  await expect(createPalletDialog).toBeHidden();

  // 21. Ensure no write requests occurred
  expect(blockedWrites).toHaveLength(0);

  console.log("Blocked writes:", blockedWrites);

  console.log("\nPL-AT-02 execution: COMPLETED");
  console.log("PL-AT-03 execution: COMPLETED");
});
