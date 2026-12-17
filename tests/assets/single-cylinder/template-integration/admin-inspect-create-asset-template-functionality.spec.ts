import { test, expect } from "@playwright/test";
import { openAddAssetForm} from "../../../../helpers/cylinder-form.helper";

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Single Cylinder
 * Objective: Verify inspect Create Asset Template functionality using the explicit actions and assertions in this test.
 * Steps: Follow the inspect Create Asset Template functionality flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - inspect Create Asset Template functionality", async ({
  page,
}) => {
  // 1. Block all write requests
  await page.context().route("**/*", async (route) => {
    const method = route.request().method();

    if (["GET", "HEAD", "OPTIONS"].includes(method)) {
      await route.continue();
      return;
    }

    await route.abort("blockedbyclient");
  });

  const apiCalls: {
    endpoint: string;
    status: number;
  }[] = [];

  // 2. Capture API responses
  page.on("response", (response) => {
    const url = new URL(response.url());

    if (url.pathname.startsWith("/api/proxy/")) {
      apiCalls.push({
        endpoint: url.pathname + url.search,
        status: response.status(),
      });
    }
  });

  // 3. Open Single Cylinder form
  const dialog = await openAddAssetForm(page);

  await dialog
    .getByRole("radio", {
      name: "Single Cylinder",
      exact: true,
    })
    .check();

  console.log("\n========== SC-AT-05 ==========");

  // 4. Populate identifiers before opening template form
  const timestamp = Date.now();

  const serialNumber = `AUTO-SN-${timestamp}`;
  const barcodeNumber = `BC${timestamp}`;

  const textboxes = dialog.getByRole("textbox");

  await expect(textboxes).toHaveCount(7);

  await textboxes.nth(0).fill(serialNumber);
  await textboxes.nth(1).fill(barcodeNumber);

  // 5. Locate Create Asset Template button
  const createTemplateButton = dialog.getByRole("button", {
    name: "Create asset template",
    exact: true,
  });

  await expect(createTemplateButton).toBeVisible();
  await expect(createTemplateButton).toBeEnabled();

  console.log("Create Template button: PASSED");

  // 6. Capture state before clicking
  const dialogsBefore = await page.getByRole("dialog").count();

  const urlBefore = page.url();

  const snapshotBefore = await page.locator("body").ariaSnapshot();

  // 7. Open Create Asset Template
  await createTemplateButton.click();

  // Temporary discovery window
  await page.waitForTimeout(1000);

  const dialogsAfter = await page.getByRole("dialog").count();

  const urlAfter = page.url();

  const snapshotAfter = await page.locator("body").ariaSnapshot();

  expect(snapshotAfter).not.toBe(snapshotBefore);

  console.log("\n========== TEMPLATE FORM NAVIGATION ==========");

  console.table([
    {
      dialogsBefore,
      dialogsAfter,
      urlBefore,
      urlAfter,
      navigationOccurred: urlBefore !== urlAfter,
    },
  ]);

  // 8. Inspect complete accessibility structure
  console.log("\n========== CREATE TEMPLATE FORM ==========");

  console.log(snapshotAfter);

  // 9. Identify active form
  const visibleDialogs = page.locator('[role="dialog"]:visible');

  const visibleDialogCount = await visibleDialogs.count();

  const activeForm =
    visibleDialogCount > 0 ? visibleDialogs.last() : page.locator("body");

  // 10. Inspect form fields
  const formFields = await activeForm
    .locator("input:visible, textarea:visible, select:visible")
    .evaluateAll((elements) =>
      elements.map((element) => {
        const input = element as HTMLInputElement;

        return {
          tag: input.tagName,
          type: input.type,
          name: input.name,
          placeholder: input.placeholder,
          value: input.value,
          required: input.required,
          disabled: input.disabled,
          readOnly: input.readOnly,
          ariaLabel: input.getAttribute("aria-label"),
        };
      }),
    );

  console.log("\n========== TEMPLATE FORM FIELDS ==========");

  console.table(formFields);

  // 11. Inspect dropdowns
  const dropdowns = await activeForm
    .getByRole("combobox")
    .evaluateAll((elements) =>
      elements.map((element) => ({
        text: element.textContent?.trim(),
        disabled:
          element.hasAttribute("disabled") ||
          element.getAttribute("aria-disabled") === "true",
        ariaLabel: element.getAttribute("aria-label"),
      })),
    );

  console.log("\n========== TEMPLATE FORM DROPDOWNS ==========");

  console.table(dropdowns);

  // 12. Inspect available buttons
  const buttons = await activeForm.getByRole("button").evaluateAll((elements) =>
    elements.map((element) => ({
      text: element.textContent?.trim(),
      ariaLabel: element.getAttribute("aria-label"),
      title: element.getAttribute("title"),
      disabled:
        element.hasAttribute("disabled") ||
        element.getAttribute("aria-disabled") === "true",
    })),
  );

  console.log("\n========== TEMPLATE FORM BUTTONS ==========");

  console.table(buttons);

  // 13. Capture evidence
  await page.screenshot({
    path: test.info().outputPath("SC-AT-05-create-template-form.png"),
    fullPage: true,
  });

  // 14. Print API calls
  console.log("\n========== TEMPLATE FORM API CALLS ==========");

  console.table(apiCalls);

  // 15. Print final discovery summary
  console.log("\n========== CREATE TEMPLATE SUMMARY ==========");

  console.table([
    {
      testId: "SC-AT-05",
      buttonAccessible: true,
      dialogsBefore,
      dialogsAfter,
      visibleDialogCount,
      formFields: formFields.length,
      dropdowns: dropdowns.length,
      buttons: buttons.length,
      urlChanged: urlBefore !== urlAfter,
    },
  ]);

  console.log("\nSC-AT-05 investigation: COMPLETED");
});
