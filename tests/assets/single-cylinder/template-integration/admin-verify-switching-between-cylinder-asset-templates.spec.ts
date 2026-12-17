import { test, expect } from "@playwright/test";
import { openAddAssetForm, selectCylinderDropdown, validateCylinderTemplateFields, type CylinderAssetTemplate } from "../../../../helpers/cylinder-form.helper";

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Single Cylinder
 * Objective: Verify verify switching between Cylinder Asset Templates using the explicit actions and assertions in this test.
 * Steps: Follow the verify switching between Cylinder Asset Templates flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - verify switching between Cylinder Asset Templates", async ({
  page,
}) => {
  // 1. Block write requests
  await page.context().route("**/*", async (route) => {
    const method = route.request().method();

    if (["GET", "HEAD", "OPTIONS"].includes(method)) {
      await route.continue();
      return;
    }

    await route.abort("blockedbyclient");
  });

  // 2. Capture template API response
  const templateResponsePromise = page.waitForResponse((response) => {
    const url = new URL(response.url());

    return (
      url.pathname === "/api/proxy/asset-batch-configs" &&
      url.searchParams.get("isPallet") === "false" &&
      response.request().method() === "GET"
    );
  });

  // 3. Open Single Cylinder form
  const dialog = await openAddAssetForm(page);

  await dialog
    .getByRole("radio", {
      name: "Single Cylinder",
      exact: true,
    })
    .check();

  const response = await templateResponsePromise;

  expect(response.status()).toBe(200);

  const body = await response.json();

  expect(body.success).toBe(true);

  const templates: CylinderAssetTemplate[] = body.data.items;

  const activeTemplates = templates.filter(
    (template) => template.active && !template.isPallet,
  );

  test.skip(
    activeTemplates.length < 2,
    "At least two active templates are required",
  );

  console.log("\n========== SC-AT-03 ==========");

  console.log(
    "Available templates:",
    activeTemplates.map((template) => template.name),
  );

  // 4. Populate manually entered fields
  const timestamp = Date.now();

  const serialNumber = `AUTO-SN-${timestamp}`;
  const barcodeNumber = `BC${timestamp}`;

  const description = "Template switching automation test";

  const textboxes = dialog.getByRole("textbox");

  await expect(textboxes).toHaveCount(7);

  await textboxes.nth(0).fill(serialNumber);
  await textboxes.nth(1).fill(barcodeNumber);
  await textboxes.nth(6).fill(description);

  const branch = await selectCylinderDropdown(page, "Select branch", "Branch");

  // 5. Prepare template switching sequence
  const switchingSequence = [...activeTemplates, activeTemplates[0]];

  const allResults: Awaited<ReturnType<typeof validateCylinderTemplateFields>> =
    [];

  const switchingResults: {
    step: number;
    template: string;
    fieldsChecked: number;
    matched: number;
    mismatched: number;
    manualFieldsPreserved: boolean;
  }[] = [];

  // 6. Switch between templates
  for (const [index, template] of switchingSequence.entries()) {
    console.log(`\n========== SWITCH ${index + 1} ==========`);

    console.log("Selecting template:", template.name);

    const dropdowns = dialog.getByRole("combobox");

    await expect(dropdowns).toHaveCount(7);

    const templateDropdown = dropdowns.nth(0);

    await expect(templateDropdown).toBeEnabled();

    await templateDropdown.click();

    const option = page.getByRole("option", {
      name: template.name,
      exact: true,
    });

    await expect(option).toBeVisible();

    await option.click();

    // 7. Validate template configuration
    const results = await validateCylinderTemplateFields(page, template);

    allResults.push(...results);

    console.table(results);

    // 8. Verify manually entered values
    await expect.soft(textboxes.nth(0)).toHaveValue(serialNumber);

    await expect.soft(textboxes.nth(1)).toHaveValue(barcodeNumber);

    await expect.soft(textboxes.nth(6)).toHaveValue(description);

    const actualBranch = (await dropdowns.nth(1).innerText())
      .replace(/▼/g, "")
      .trim();

    expect.soft(actualBranch).toBe(branch);

    const manualFieldsPreserved =
      (await textboxes.nth(0).inputValue()) === serialNumber &&
      (await textboxes.nth(1).inputValue()) === barcodeNumber &&
      (await textboxes.nth(6).inputValue()) === description &&
      actualBranch === branch;

    console.log("\n========== MANUAL FIELD PRESERVATION ==========");

    console.table([
      {
        template: template.name,
        serialNumber: await textboxes.nth(0).inputValue(),
        barcodeNumber: await textboxes.nth(1).inputValue(),
        branch: actualBranch,
        description: await textboxes.nth(6).inputValue(),
        preserved: manualFieldsPreserved,
      },
    ]);

    switchingResults.push({
      step: index + 1,
      template: template.name,
      fieldsChecked: results.length,
      matched: results.filter((item) => item.status === "PASS").length,
      mismatched: results.filter((item) => item.status === "FAIL").length,
      manualFieldsPreserved,
    });

    // 9. Capture evidence for each switch
    await page.screenshot({
      path: test.info().outputPath(`SC-AT-03-switch-${index + 1}.png`),
      fullPage: true,
    });
  }

  // 10. Print final summary
  console.log("\n========== TEMPLATE SWITCHING SUMMARY ==========");

  console.table(switchingResults);

  console.log("Template selections:", switchingSequence.length);

  console.log("Total field comparisons:", allResults.length);

  console.log(
    "Matched:",
    allResults.filter((item) => item.status === "PASS").length,
  );

  console.log(
    "Mismatched:",
    allResults.filter((item) => item.status === "FAIL").length,
  );

  // 11. Cancel without saving
  await dialog
    .getByRole("button", {
      name: "Cancel",
      exact: true,
    })
    .click();

  await expect(dialog).not.toBeVisible();

  console.log("\nSC-AT-03 investigation: COMPLETED");
});
