import { test, expect } from "@playwright/test";
import { convertToUiDate, openAddAssetForm, type CylinderAssetTemplate } from "../../../../helpers/cylinder-form.helper";

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Single Cylinder
 * Objective: Verify verify Cylinder Asset Template auto-population using the explicit actions and assertions in this test.
 * Steps: Follow the verify Cylinder Asset Template auto-population flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - verify Cylinder Asset Template auto-population", async ({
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

  // 2. Wait for the template API response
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

  // 4. Extract actual template configurations
  const templateResponse = await templateResponsePromise;

  expect(templateResponse.status()).toBe(200);

  const responseBody = await templateResponse.json();

  expect(responseBody.success).toBe(true);

  const templates: CylinderAssetTemplate[] = responseBody.data.items;

  expect(Array.isArray(templates)).toBe(true);

  const activeTemplates = templates.filter(
    (template) => template.active && !template.isPallet,
  );

  test.skip(
    activeTemplates.length === 0,
    "No active Cylinder Asset Templates available",
  );

  // Select first available template dynamically
  const template = activeTemplates[0];

  console.log("\n========== SC-AT-02 ==========");

  console.log("Selected template:", template.name);
  console.log("Template ID:", template.id);

  // 5. Prepare expected field values
  const expectedValues = {
    cylinderType: template.assetType.name,
    productCode: template.productCode,
    manufacturer: template.manufacturer.name,
    capacity: template.capacity.name,
    valveSize: template.valve.code,
    manufactureDate: convertToUiDate(template.mfgDate),
    latestTestDate: convertToUiDate(template.lastTestDate),
    retestDueDate: convertToUiDate(template.retestDate),
  };

  console.log("\n========== EXPECTED TEMPLATE VALUES ==========");

  console.table(expectedValues);

  // 6. Verify initial form state
  const textboxes = dialog.getByRole("textbox");

  await expect(textboxes).toHaveCount(7);

  const serialNumber = textboxes.nth(0);
  const barcodeNumber = textboxes.nth(1);

  await expect(serialNumber).toHaveValue("");
  await expect(barcodeNumber).toHaveValue("");

  const templateDropdown = dialog.getByRole("combobox").filter({
    hasText: /^Select Asset Template\s*▼?\s*$/i,
  });

  await expect(templateDropdown).toBeEnabled({
    timeout: 15000,
  });

  // 7. Select the template
  await templateDropdown.click();

  const templateOption = page.getByRole("option", {
    name: template.name,
    exact: true,
  });

  await expect(templateOption).toBeVisible();

  await templateOption.click();

  console.log("Template selected:", template.name);

  // 8. Verify dropdown auto-population
  const dropdownExpectations = [
    {
      field: "Cylinder Type",
      expected: expectedValues.cylinderType,
    },
    {
      field: "Product Code",
      expected: expectedValues.productCode,
    },
    {
      field: "Manufacturer",
      expected: expectedValues.manufacturer,
    },
    {
      field: "Capacity",
      expected: expectedValues.capacity,
    },
    {
      field: "Valve Size",
      expected: expectedValues.valveSize,
    },
  ];

  const results: {
    field: string;
    expected: string;
    actual: string;
    status: string;
  }[] = [];

  for (const item of dropdownExpectations) {
    const escapedValue = item.expected.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const populatedDropdown = dialog.getByRole("combobox").filter({
      hasText: new RegExp(`^${escapedValue}\\s*▼?\\s*$`, "i"),
    });

    await expect
      .soft(
        populatedDropdown,
        `${item.field} should be populated from template`,
      )
      .toHaveCount(1, {
        timeout: 10000,
      });

    const matched = (await populatedDropdown.count()) === 1;

    results.push({
      field: item.field,
      expected: item.expected,
      actual: matched
        ? (await populatedDropdown.innerText()).trim()
        : "(expected value not found)",
      status: matched ? "PASS" : "FAIL",
    });
  }

  // 9. Verify date auto-population
  const dateInputs = dialog.getByPlaceholder("MM/DD/YYYY");

  await expect(dateInputs).toHaveCount(3);

  const dateExpectations = [
    {
      field: "Manufacture Date",
      expected: expectedValues.manufactureDate,
    },
    {
      field: "Latest Test Date",
      expected: expectedValues.latestTestDate,
    },
    {
      field: "Retest Due Date",
      expected: expectedValues.retestDueDate,
    },
  ];

  for (const [index, item] of dateExpectations.entries()) {
    const input = dateInputs.nth(index);

    await expect
      .soft(input, `${item.field} should be populated from template`)
      .toHaveValue(item.expected);

    const actual = await input.inputValue();

    results.push({
      field: item.field,
      expected: item.expected,
      actual,
      status: actual === item.expected ? "PASS" : "FAIL",
    });
  }

  // 10. Verify identifiers remain empty
  await expect.soft(serialNumber).toHaveValue("");
  await expect.soft(barcodeNumber).toHaveValue("");

  // 11. Inspect remaining form state
  console.log("\n========== FORM STATE AFTER TEMPLATE SELECTION ==========");

  console.table(
    await dialog.getByRole("combobox").evaluateAll((elements) =>
      elements.map((element) => ({
        text: element.textContent?.trim(),
        disabled:
          element.hasAttribute("disabled") ||
          element.getAttribute("aria-disabled") === "true",
      })),
    ),
  );

  console.log(await dialog.ariaSnapshot());

  // 12. Print comparison results
  console.log("\n========== TEMPLATE AUTO-POPULATION SUMMARY ==========");

  console.table(results);

  console.log("Template:", template.name);
  console.log("Fields checked:", results.length);

  console.log(
    "Matched:",
    results.filter((item) => item.status === "PASS").length,
  );

  console.log(
    "Mismatched:",
    results.filter((item) => item.status === "FAIL").length,
  );

  // 13. Capture evidence
  await page.screenshot({
    path: test.info().outputPath("SC-AT-02-template-auto-population.png"),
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

  console.log("\nSC-AT-02 investigation: COMPLETED");
});
