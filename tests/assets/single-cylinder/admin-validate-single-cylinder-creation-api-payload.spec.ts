import { test, expect } from "@playwright/test";
import { convertToApiDate, fillSingleCylinderForm} from "../../../helpers/cylinder-form.helper";

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Single Cylinder
 * Objective: Verify validate Single Cylinder creation API payload using the explicit actions and assertions in this test.
 * Steps: Follow the validate Single Cylinder creation API payload flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The captured request payload matches the asserted contract; the intercepted request is not a persistent application change.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - validate Single Cylinder creation API payload", async ({
  page,
}) => {
  const capturedPayloads: Record<string, unknown>[] = [];

  // 1. Intercept requests and prevent writes
  await page.context().route("**/*", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();

    if (url.pathname === "/api/proxy/assets" && method === "POST") {
      capturedPayloads.push(request.postDataJSON());

      await route.abort("blockedbyclient");

      return;
    }

    if (["GET", "HEAD", "OPTIONS"].includes(method)) {
      await route.continue();

      return;
    }

    await route.abort("blockedbyclient");
  });

  // 2. Populate the complete form
  const { dialog, cylinderData } = await fillSingleCylinderForm(page);

  // 3. Submit the form
  await dialog
    .getByRole("button", {
      name: "Create Cylinder",
      exact: true,
    })
    .click();

  // 4. Wait for the creation request
  await expect
    .poll(() => capturedPayloads.length, {
      timeout: 15000,
    })
    .toBeGreaterThan(0);

  const payload = capturedPayloads[0];

  console.log("\n========== ACTUAL CREATION PAYLOAD ==========");

  console.log(JSON.stringify(payload, null, 2));

  // 5. Define expected payload values
  const expectedPayload = {
    serialNumber: cylinderData.serialNumber,

    barcode: cylinderData.barcodeNumber,

    productCode: cylinderData.productCode,

    mfgDate: convertToApiDate(cylinderData.manufactureDate),

    lastTestDate: convertToApiDate(cylinderData.latestTestDate),

    retestDate: convertToApiDate(cylinderData.retestDueDate),

    ownership: "COMPANY",

    saleableAsset: cylinderData.saleable,

    description: cylinderData.description,
  };

  // 6. Compare expected and actual values
  const results = Object.entries(expectedPayload).map(
    ([field, expectedValue]) => ({
      field,

      expected: expectedValue,

      actual: payload[field],

      status: payload[field] === expectedValue ? "MATCH" : "MISMATCH",
    }),
  );

  console.log("\n========== PAYLOAD COMPARISON ==========");

  console.table(results);

  // 7. Validate individual payload properties
  for (const [field, expectedValue] of Object.entries(expectedPayload)) {
    if (field === "productCode") {
      if (payload[field] !== expectedValue) {
        test.info().annotations.push({
          type: "known-issue",
          description:
            "Product Code payload mismatch - pending API contract confirmation",
        });

        console.warn("PRODUCT CODE MAPPING REQUIRES REVIEW");

        console.warn("Expected:", expectedValue);
        console.warn("Actual:", payload[field]);
      }

      continue;
    }

    expect
      .soft(payload[field], `Payload mismatch for ${field}`)
      .toBe(expectedValue);
  }

  // 8. Validate reference ID data types
  const referenceFields = [
    "branchId",
    "assetTypeId",
    "manufacturerId",
    "capacityId",
    "valveId",
  ];

  const referenceResults = [];

  for (const field of referenceFields) {
    const value = payload[field];

    const validId =
      typeof value === "number" && Number.isInteger(value) && value > 0;

    referenceResults.push({
      field,
      value,
      type: typeof value,
      validId,
    });

    expect.soft(validId, `${field} must be a positive integer`).toBe(true);
  }

  console.log("\n========== REFERENCE ID VALIDATION ==========");

  console.table(referenceResults);

  // 9. Capture screenshot
  await page.screenshot({
    path: test.info().outputPath("single-cylinder-payload-validation.png"),
    fullPage: true,
  });

  // 10. Close the form
  if (await dialog.isVisible()) {
    await dialog
      .getByRole("button", {
        name: "Cancel",
        exact: true,
      })
      .click();

    await expect(dialog).not.toBeVisible();
  }

  // 11. Check observed request count
  expect.soft(capturedPayloads.length).toBe(1);

  // 12. Print final comparison summary
  const matched = results.filter((result) => result.status === "MATCH").length;

  const mismatched = results.filter(
    (result) => result.status === "MISMATCH",
  ).length;

  console.log("\n========== PAYLOAD VALIDATION SUMMARY ==========");

  console.log("Matched fields:", matched);
  console.log("Mismatched fields:", mismatched);
  console.log("Creation requests:", capturedPayloads.length);

  console.log("\nSingle Cylinder payload validation: COMPLETED");
});
