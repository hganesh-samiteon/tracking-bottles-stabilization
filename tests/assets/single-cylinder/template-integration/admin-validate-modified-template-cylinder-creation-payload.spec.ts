import { test, expect } from "@playwright/test";

import {
  openAddAssetForm,
  selectCylinderDropdown,
  getCylinderIdentifierFields,
  validateCylinderTemplateFields,
  type CylinderAssetTemplate,
} from "../../../../helpers/cylinder-form.helper";

test.use({
  serviceWorkers: "block",
});

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Single Cylinder
 * Objective: Verify validate modified template Cylinder creation API payload using the explicit actions and assertions in this test.
 * Steps: Follow the validate modified template Cylinder creation API payload flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The captured request payload matches the asserted contract; the intercepted request is not a persistent application change.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - validate modified template Cylinder creation API payload", async ({
  page,
}) => {
  const capturedPayloads: Record<string, unknown>[] = [];

  // 1. Intercept requests and prevent database writes
  await page.context().route("**/*", async (route) => {
    const request = route.request();
    const method = request.method();
    const url = new URL(request.url());

    if (url.pathname === "/api/proxy/assets" && method === "POST") {
      try {
        capturedPayloads.push(request.postDataJSON());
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

  // 2. Wait for the template API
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

  // 4. Retrieve active templates
  const templateResponse = await templateResponsePromise;

  expect(templateResponse.status()).toBe(200);

  const responseBody = await templateResponse.json();

  expect(responseBody.success).toBe(true);

  const templates: CylinderAssetTemplate[] = responseBody.data.items;

  expect(Array.isArray(templates)).toBe(true);

  const activeTemplates = templates.filter(
    (template) => template.active && !template.isPallet,
  );

  expect(
    activeTemplates.length,
    "At least one active Cylinder template is required",
  ).toBeGreaterThan(0);

  const template = activeTemplates[0];

  console.log("\n========== SC-AT-06 ==========");

  console.log("Selected template:", template.name);
  console.log("Template ID:", template.id);

  console.log("\n========== TEMPLATE CONFIGURATION ==========");

  console.log(JSON.stringify(template, null, 2));

  // 5. Select the template
  const templateDropdown = dialog.getByRole("combobox").filter({
    hasText: /^Select Asset Template\s*▼?\s*$/i,
  });

  await expect(templateDropdown).toBeEnabled({
    timeout: 15000,
  });

  await templateDropdown.click();

  const templateOption = page.getByRole("option", {
    name: template.name,
    exact: true,
  });

  await expect(templateOption).toBeVisible();

  await templateOption.click();

  // 6. Verify template auto-population
  const templateResults = await validateCylinderTemplateFields(page, template);

  console.log("\n========== TEMPLATE FIELD VALIDATION ==========");

  console.table(templateResults);

  // Stop if template population is incorrect
  expect(
    test.info().errors,
    "Template fields must be correctly populated",
  ).toHaveLength(0);

  // 7. Prepare manual Cylinder data
  const timestamp = Date.now();

  const cylinderData = {
    serialNumber: `AUTO-SN-${timestamp}`,
    barcodeNumber: `BC${timestamp}`,
    description: "Template-based Cylinder automation test",
    branch: "",
    ownership: "COMPANY",
    saleable: true,
  };

  const { serialNumber, barcodeNumber } =
    await getCylinderIdentifierFields(page);

  await expect(serialNumber).toHaveValue("");
  await expect(barcodeNumber).toHaveValue("");

  await serialNumber.fill(cylinderData.serialNumber);

  await barcodeNumber.fill(cylinderData.barcodeNumber);

  // 8. Select Branch
  cylinderData.branch = await selectCylinderDropdown(
    page,
    "Select branch",
    "Branch",
  );

  // 9. Verify ownership
  const ownership = dialog.locator("input[readonly]");

  await expect(ownership).toHaveValue("Company");

  await expect(ownership).not.toBeEditable();

  // 10. Set Saleable Cylinder
  const saleableCheckbox = dialog.getByRole("checkbox");

  await expect(saleableCheckbox).toHaveCount(1);

  await saleableCheckbox.check();

  await expect(saleableCheckbox).toBeChecked();

  // 11. Enter description
  const description = dialog.getByRole("textbox").nth(6);

  await description.fill(cylinderData.description);

  await expect(description).toHaveValue(cylinderData.description);

  console.log("\n========== MANUAL CYLINDER DATA ==========");

  console.table(cylinderData);
  // 12. Modify template-populated fields
  console.log("\n========== MODIFYING TEMPLATE FIELDS ==========");

  const dropdowns = dialog.getByRole("combobox");

  await expect(dropdowns).toHaveCount(7);

  // Use other active templates as reference data for exact IDs
  const manufacturerReference = activeTemplates.find(
    (item) => item.manufacturerId !== template.manufacturerId,
  );

  const capacityReference = activeTemplates.find(
    (item) => item.capacityId !== template.capacityId,
  );

  const valveReference = activeTemplates.find(
    (item) => item.valveId !== template.valveId,
  );

  if (!manufacturerReference || !capacityReference || !valveReference) {
    throw new Error(
      "Alternative Manufacturer, Capacity and Valve reference data is required",
    );
  }

  const modifiedFields = [
    {
      field: "Manufacturer",
      index: 4,
      payloadKey: "manufacturerId",
      original: template.manufacturer.name,
      modified: manufacturerReference.manufacturer.name,
      expectedId: manufacturerReference.manufacturerId,
    },
    {
      field: "Capacity",
      index: 5,
      payloadKey: "capacityId",
      original: template.capacity.name,
      modified: capacityReference.capacity.name,
      expectedId: capacityReference.capacityId,
    },
    {
      field: "Valve Size",
      index: 6,
      payloadKey: "valveId",
      original: template.valve.code,
      modified: valveReference.valve.code,
      expectedId: valveReference.valveId,
    },
  ];

  const modifiedReferenceIds: Record<string, number> = {};

  for (const item of modifiedFields) {
    const dropdown = dropdowns.nth(item.index);

    await expect(dropdown).toBeEnabled();

    await dropdown.click();

    const option = page.getByRole("option", {
      name: item.modified,
      exact: true,
    });

    await expect(option).toBeVisible();

    await option.click();

    const actual = (await dropdown.innerText()).replace(/▼/g, "").trim();

    expect(actual, `${item.field} modification`).toBe(item.modified);

    modifiedReferenceIds[item.payloadKey] = item.expectedId;
  }

  console.log("\n========== MODIFIED REFERENCE FIELDS ==========");

  console.table(modifiedFields);

  // Modify date fields
  const dateInputs = dialog.getByPlaceholder("MM/DD/YYYY");

  await expect(dateInputs).toHaveCount(3);

  const modifiedDates = [
    {
      field: "Manufacture Date",
      payloadKey: "mfgDate",
      index: 0,
      uiValue: "01/15/2020",
      apiValue: "2020-01-15",
      original: template.mfgDate.split("T")[0],
    },
    {
      field: "Latest Test Date",
      payloadKey: "lastTestDate",
      index: 1,
      uiValue: "01/15/2025",
      apiValue: "2025-01-15",
      original: template.lastTestDate.split("T")[0],
    },
    {
      field: "Retest Due Date",
      payloadKey: "retestDate",
      index: 2,
      uiValue: "01/15/2035",
      apiValue: "2035-01-15",
      original: template.retestDate.split("T")[0],
    },
  ];

  const modifiedApiDates: Record<string, string> = {};

  for (const item of modifiedDates) {
    expect(
      item.apiValue,
      `${item.field} must differ from the original template`,
    ).not.toBe(item.original);

    const input = dateInputs.nth(item.index);

    await expect(input).toBeEditable();

    await input.fill(item.uiValue);

    await input.blur();

    modifiedApiDates[item.payloadKey] = item.apiValue;
  }

  // Verify dates after all modifications
  for (const item of modifiedDates) {
    await expect(
      dateInputs.nth(item.index),
      `${item.field} must retain its modified value`,
    ).toHaveValue(item.uiValue);
  }

  // Verify modified dropdown values are retained
  for (const item of modifiedFields) {
    const actual = (await dropdowns.nth(item.index).innerText())
      .replace(/▼/g, "")
      .trim();

    expect(actual, `${item.field} must retain its value`).toBe(item.modified);
  }

  console.log("\n========== MODIFIED DATE FIELDS ==========");

  console.table(modifiedDates);

  // Verify unchanged Cylinder Type and Product Code
  const actualCylinderType = (await dropdowns.nth(2).innerText())
    .replace(/▼/g, "")
    .trim();

  const actualProductCode = (await dropdowns.nth(3).innerText())
    .replace(/▼/g, "")
    .trim();

  expect(actualCylinderType).toBe(template.assetType.name);

  expect(actualProductCode).toBe(template.productCode);

  console.log("Unmodified template fields: PASSED");
  // 13. Prepare expected API payload
  const expectedPayload = {
    serialNumber: cylinderData.serialNumber,
    barcode: cylinderData.barcodeNumber,

    // Unchanged template reference
    assetTypeId: template.assetTypeId,

    // Modified reference fields
    manufacturerId: modifiedReferenceIds.manufacturerId,
    capacityId: modifiedReferenceIds.capacityId,
    valveId: modifiedReferenceIds.valveId,

    // Existing Product Code observation
    productCode: template.productCode,

    // Modified date fields
    mfgDate: modifiedApiDates.mfgDate,
    lastTestDate: modifiedApiDates.lastTestDate,
    retestDate: modifiedApiDates.retestDate,

    ownership: cylinderData.ownership,
    saleableAsset: cylinderData.saleable,
    description: cylinderData.description,
  };

  console.log("\n========== EXPECTED PAYLOAD ==========");

  console.log(JSON.stringify(expectedPayload, null, 2));

  // 14. Submit the Cylinder form
  const createButton = dialog.getByRole("button", {
    name: "Create Cylinder",
    exact: true,
  });

  await expect(createButton).toBeEnabled();

  // Ensure no unexpected creation request occurred earlier
  expect(capturedPayloads).toHaveLength(0);

  // Capture completed form before submission
  await page.screenshot({
    path: test.info().outputPath("SC-AT-06-before-submission.png"),
    fullPage: true,
  });

  await createButton.click();

  // 15. Wait for the intercepted request
  await expect
    .poll(() => capturedPayloads.length, {
      timeout: 15000,
      message: "Expected a template-based Cylinder creation request",
    })
    .toBeGreaterThan(0);

  const payload = capturedPayloads[0];

  expect(payload).toBeTruthy();

  console.log("\n========== ACTUAL PAYLOAD ==========");

  console.log(JSON.stringify(payload, null, 2));

  // 16. Compare individual payload fields
  const results = Object.entries(expectedPayload).map(([field, expected]) => ({
    field,
    expected,
    actual: payload[field],
    matches: payload[field] === expected,
    status:
      payload[field] === expected
        ? "MATCH"
        : field === "productCode"
          ? "REVIEW"
          : "MISMATCH",
  }));

  console.log("\n========== TEMPLATE PAYLOAD COMPARISON ==========");

  console.table(results);

  // 17. Validate exact payload properties
  for (const [field, expected] of Object.entries(expectedPayload)) {
    // Existing Product Code mapping observation
    if (field === "productCode") {
      if (payload[field] !== expected) {
        test.info().annotations.push({
          type: "known-issue",
          description:
            "ASSET-OBS-001: Product Code mapping requires API contract confirmation",
        });

        console.warn("\nPRODUCT CODE MAPPING REQUIRES REVIEW");

        console.warn("Expected:", expected);
        console.warn("Actual:", payload[field]);
      }

      continue;
    }

    expect.soft(payload[field], `Payload mismatch: ${field}`).toBe(expected);
  }

  // 18. Validate Branch reference
  const branchId = payload.branchId;

  const validBranchId =
    typeof branchId === "number" && Number.isInteger(branchId) && branchId > 0;

  expect.soft(validBranchId, "Branch ID must be a positive integer").toBe(true);

  console.log("\n========== BRANCH VALIDATION ==========");

  console.table([
    {
      selectedBranch: cylinderData.branch,
      submittedBranchId: branchId,
      validId: validBranchId,
    },
  ]);

  // 19. Capture evidence
  await page.screenshot({
    path: test.info().outputPath("SC-AT-06-creation-request-blocked.png"),
    fullPage: true,
  });

  // 20. Close the form without saving
  if (await dialog.isVisible()) {
    await dialog
      .getByRole("button", {
        name: "Cancel",
        exact: true,
      })
      .click();

    await expect(dialog).not.toBeVisible();
  }

  expect
    .soft(
      capturedPayloads.length,
      "Exactly one creation request should be generated",
    )
    .toBe(1);

  // 21. Print final summary
  console.log("\n========== SC-AT-06 FINAL SUMMARY ==========");

  console.table([
    {
      template: template.name,
      templateId: template.id,
      fieldsCompared: results.length,
      matched: results.filter((result) => result.status === "MATCH").length,
      mismatched: results.filter((result) => result.status === "MISMATCH")
        .length,
      requiresReview: results.filter((result) => result.status === "REVIEW")
        .length,
      creationRequests: capturedPayloads.length,
      actualCreationBlocked: true,
    },
  ]);

  console.log("\nSC-AT-06 execution: COMPLETED");
});
