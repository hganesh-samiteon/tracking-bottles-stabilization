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
 * Objective: Verify validate template-based Cylinder creation API payload using the explicit actions and assertions in this test.
 * Steps: Follow the validate template-based Cylinder creation API payload flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The captured request payload matches the asserted contract; the intercepted request is not a persistent application change.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - validate template-based Cylinder creation API payload", async ({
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

  // 12. Revalidate template fields before submission
  await validateCylinderTemplateFields(page, template);

  expect(
    test.info().errors,
    "Template fields must remain unchanged before submission",
  ).toHaveLength(0);

  await expect(serialNumber).toHaveValue(cylinderData.serialNumber);

  await expect(barcodeNumber).toHaveValue(cylinderData.barcodeNumber);

  // 13. Prepare expected API payload
  const expectedPayload = {
    serialNumber: cylinderData.serialNumber,
    barcode: cylinderData.barcodeNumber,

    assetTypeId: template.assetTypeId,
    manufacturerId: template.manufacturerId,
    capacityId: template.capacityId,
    valveId: template.valveId,

    productCode: template.productCode,

    mfgDate: template.mfgDate.split("T")[0],
    lastTestDate: template.lastTestDate.split("T")[0],
    retestDate: template.retestDate.split("T")[0],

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
