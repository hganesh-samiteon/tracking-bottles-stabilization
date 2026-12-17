import { test, expect } from "@playwright/test";

import { openAddAssetForm } from "../../../helpers/cylinder-form.helper";

test.use({
  serviceWorkers: "block",
});

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Pallet
 * Objective: Verify inspect Pallet initial form state using the explicit actions and assertions in this test.
 * Steps: Follow the inspect Pallet initial form state flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - inspect Pallet initial form state", async ({ page }) => {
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

  // 2. Open Add Asset form
  const dialog = await openAddAssetForm(page);

  console.log("\n========== PL-01 ==========");

  // 3. Select Pallet creation mode
  const palletRadio = dialog.getByRole("radio", {
    name: "Pallet",
    exact: true,
  });

  await expect(palletRadio).toBeVisible();

  await palletRadio.check();

  await expect(palletRadio).toBeChecked();

  await expect(dialog).toBeVisible();

  // 4. Verify other creation modes are unselected
  await expect(
    dialog.getByRole("radio", {
      name: "Single Cylinder",
      exact: true,
    }),
  ).not.toBeChecked();

  await expect(
    dialog.getByRole("radio", {
      name: "Bulk Upload",
      exact: true,
    }),
  ).not.toBeChecked();

  // 5. Inspect dialog heading
  console.log("\n========== PALLET FORM HEADING ==========");

  console.log(await dialog.getByRole("heading").allTextContents());

  // 6. Inspect textbox fields
  const textboxes = dialog.getByRole("textbox");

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

  console.log("\n========== PALLET TEXTBOX FIELDS ==========");

  console.table(textboxDetails);

  // 7. Inspect dropdown fields
  const dropdowns = dialog.getByRole("combobox");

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

  console.log("\n========== PALLET DROPDOWN FIELDS ==========");

  console.table(dropdownDetails);

  // 8. Inspect checkbox fields
  const checkboxes = dialog.getByRole("checkbox");

  console.log("\n========== PALLET CHECKBOXES ==========");

  console.log("Checkbox count:", await checkboxes.count());

  // 9. Inspect date fields
  const dateInputs = dialog.getByPlaceholder("MM/DD/YYYY");

  console.log("\n========== PALLET DATE FIELDS ==========");

  console.log("Date field count:", await dateInputs.count());

  // 10. Inspect ownership
  const ownership = dialog.locator("input[readonly]");

  await expect(ownership).toHaveCount(1);

  await expect(ownership).toHaveValue("Company");

  await expect(ownership).not.toBeEditable();

  console.log("\n========== OWNERSHIP VALIDATION ==========");

  console.table([
    {
      expected: "Company",
      actual: await ownership.inputValue(),
      editable: await ownership.isEditable(),
    },
  ]);

  // 11. Inspect form buttons
  const buttons = dialog.getByRole("button");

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

  console.log("\n========== PALLET FORM BUTTONS ==========");

  console.table(buttonDetails);

  // 12. Capture complete accessibility snapshot
  console.log("\n========== PALLET FORM SNAPSHOT ==========");

  console.log(await dialog.ariaSnapshot());

  // 13. Print inspection summary
  console.log("\n========== PL-01 FINAL SUMMARY ==========");

  console.table([
    {
      palletSelected: await palletRadio.isChecked(),
      textboxes: await textboxes.count(),
      dropdowns: await dropdowns.count(),
      checkboxes: await checkboxes.count(),
      dateFields: await dateInputs.count(),
      ownership: await ownership.inputValue(),
      ownershipEditable: await ownership.isEditable(),
    },
  ]);

  // 14. Capture evidence
  await page.screenshot({
    path: test.info().outputPath("PL-01-pallet-initial-form.png"),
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

  // 16. Verify no creation request was generated
  const creationRequests = blockedWrites.filter(
    (request) => request === "POST /api/proxy/assets",
  );

  expect(creationRequests).toHaveLength(0);

  console.log("Blocked write requests:", blockedWrites);

  console.log("\nPL-01 execution: COMPLETED");
});
