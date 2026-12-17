import { test, expect } from "@playwright/test";
import { changeTemplateDropdown, openAddAssetForm, validateCylinderTemplateFields, type CylinderAssetTemplate } from "../../../../helpers/cylinder-form.helper";

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Single Cylinder
 * Objective: Verify verify editing template-populated Cylinder fields using the explicit actions and assertions in this test.
 * Steps: Follow the verify editing template-populated Cylinder fields flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - verify editing template-populated Cylinder fields", async ({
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
    activeTemplates.length === 0,
    "No active Cylinder Asset Templates available",
  );

  const template = activeTemplates[0];

  console.log("\n========== SC-AT-04 ==========");

  console.log("Selected template:", template.name);

  // 4. Select Asset Template
  const dropdowns = dialog.getByRole("combobox");

  await expect(dropdowns).toHaveCount(7);

  const templateDropdown = dropdowns.nth(0);

  await expect(templateDropdown).toBeEnabled();

  await templateDropdown.click();

  await page
    .getByRole("option", {
      name: template.name,
      exact: true,
    })
    .click();

  // 5. Validate initial template configuration
  const initialResults = await validateCylinderTemplateFields(page, template);

  console.log("\n========== INITIAL TEMPLATE VALUES ==========");

  console.table(initialResults);

  // 6. Modify independent dropdown fields
  const modificationResults = [];

  const editableDropdowns = [
    {
      field: "Manufacturer",
      index: 4,
    },
    {
      field: "Capacity",
      index: 5,
    },
    {
      field: "Valve Size",
      index: 6,
    },
  ];

  for (const item of editableDropdowns) {
    const result = await changeTemplateDropdown(page, item.index, item.field);

    modificationResults.push(result);
  }

  // 7. Modify template-populated dates
  const dateInputs = dialog.getByPlaceholder("MM/DD/YYYY");

  await expect(dateInputs).toHaveCount(3);

  const dateCases = [
    {
      field: "Manufacture Date",
      index: 0,
      value: "01/15/2020",
    },
    {
      field: "Latest Test Date",
      index: 1,
      value: "01/15/2025",
    },
    {
      field: "Retest Due Date",
      index: 2,
      value: "01/15/2035",
    },
  ];

  const originalDates = await Promise.all(
    dateCases.map((item) => dateInputs.nth(item.index).inputValue()),
  );

  for (const item of dateCases) {
    const input = dateInputs.nth(item.index);

    await expect(input).toBeEditable();

    await input.fill(item.value);
    await input.blur();
  }

  // 8. Verify dates after all modifications
  for (const item of dateCases) {
    const input = dateInputs.nth(item.index);

    await expect.soft(input).toHaveValue(item.value);

    const actual = await input.inputValue();

    modificationResults.push({
      field: item.field,
      original: originalDates[item.index],
      expected: item.value,
      actual,
      status: actual === item.value ? "PASS" : "FAIL",
    });
  }

  // 9. Verify unrelated fields remain unchanged
  const cylinderType = (await dropdowns.nth(2).innerText())
    .replace(/▼/g, "")
    .trim();

  const productCode = (await dropdowns.nth(3).innerText())
    .replace(/▼/g, "")
    .trim();

  expect.soft(cylinderType).toBe(template.assetType.name);

  expect.soft(productCode).toBe(template.productCode);

  // 10. Verify dropdown modifications persisted
  for (const [index, item] of editableDropdowns.entries()) {
    const result = modificationResults[index];

    if (result.status === "SKIPPED") {
      continue;
    }

    const actual = (await dropdowns.nth(item.index).innerText())
      .replace(/▼/g, "")
      .trim();

    expect
      .soft(actual, `${item.field} should retain its modified value`)
      .toBe(result.expected);

    result.actual = actual;

    result.status = actual === result.expected ? "PASS" : "FAIL";
  }

  // 11. Inspect template selection after modifications
  const selectedTemplate = (await dropdowns.nth(0).innerText())
    .replace(/▼/g, "")
    .trim();

  console.log("\n========== TEMPLATE SELECTION STATE ==========");

  console.table([
    {
      originalTemplate: template.name,
      currentTemplate: selectedTemplate,
      templateRetained: selectedTemplate === template.name,
    },
  ]);

  // 12. Print final results
  console.log("\n========== TEMPLATE MODIFICATION SUMMARY ==========");

  console.table(modificationResults);

  console.log(
    "Passed:",
    modificationResults.filter((item) => item.status === "PASS").length,
  );

  console.log(
    "Failed:",
    modificationResults.filter((item) => item.status === "FAIL").length,
  );

  console.log(
    "Skipped:",
    modificationResults.filter((item) => item.status === "SKIPPED").length,
  );

  console.log("\n========== FINAL FORM STATE ==========");

  console.log(await dialog.ariaSnapshot());

  // 13. Capture evidence
  await page.screenshot({
    path: test.info().outputPath("SC-AT-04-template-modification.png"),
    fullPage: true,
  });

  // 14. Cancel without saving
  await dialog
    .getByRole("button", {
      name: "Cancel",
      exact: true,
    })
    .click();

  await expect(dialog).not.toBeVisible();

  console.log("\nSC-AT-04 investigation: COMPLETED");
});
