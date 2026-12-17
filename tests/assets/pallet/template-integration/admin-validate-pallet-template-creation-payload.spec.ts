import { test, expect } from "@playwright/test";

import { fillPalletTemplateForm } from "../../../../helpers/pallet-form.helper";

test.use({
  serviceWorkers: "block",
});

type ReferenceItem = {
  id: number;
  name: string;
  active?: boolean;
  isPallet?: boolean;
};

type CapturedRequest = {
  method: string;
  endpoint: string;
  payload: unknown;
};

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Pallet
 * Objective: Verify validate Pallet Template creation payload using the explicit actions and assertions in this test.
 * Steps: Follow the validate Pallet Template creation payload flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The captured request payload matches the asserted contract; the intercepted request is not a persistent application change.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - validate Pallet Template creation payload", async ({ page }) => {
  const blockedWrites: CapturedRequest[] = [];

  // 1. Intercept and block all write requests
  await page.context().route("**/*", async (route) => {
    const request = route.request();
    const method = request.method();
    const url = new URL(request.url());

    if (["GET", "HEAD", "OPTIONS"].includes(method)) {
      await route.continue();
      return;
    }

    let payload: unknown;

    try {
      payload = request.postDataJSON();
    } catch {
      payload = request.postData();
    }

    blockedWrites.push({
      method,
      endpoint: url.pathname,
      payload,
    });

    await route.abort("blockedbyclient");
  });

  // 2. Register reference API listeners
  const manufacturerResponsePromise = page.waitForResponse((response) => {
    const url = new URL(response.url());

    return (
      response.request().method() === "GET" &&
      url.pathname === "/api/proxy/manufacturers" &&
      url.searchParams.get("limit") === "100"
    );
  });

  const assetTypeResponsePromise = page.waitForResponse((response) => {
    const url = new URL(response.url());

    return (
      response.request().method() === "GET" &&
      url.pathname === "/api/proxy/asset-types" &&
      url.searchParams.get("active") === "true" &&
      url.searchParams.get("isPallet") === "true"
    );
  });

  console.log("\n========== PL-AT-05 ==========");

  // 3. Populate complete Template form
  const { dialog, templateData, templateName, dropdowns } =
    await fillPalletTemplateForm(page);

  // 4. Retrieve reference API responses
  const [manufacturerResponse, assetTypeResponse] = await Promise.all([
    manufacturerResponsePromise,
    assetTypeResponsePromise,
  ]);

  expect(manufacturerResponse.status()).toBe(200);
  expect(assetTypeResponse.status()).toBe(200);

  const manufacturerBody = await manufacturerResponse.json();

  const assetTypeBody = await assetTypeResponse.json();

  expect(manufacturerBody.success).toBe(true);
  expect(assetTypeBody.success).toBe(true);

  const manufacturers: ReferenceItem[] = manufacturerBody.data.items;

  const assetTypes: ReferenceItem[] = assetTypeBody.data.items;

  expect(Array.isArray(manufacturers)).toBe(true);
  expect(Array.isArray(assetTypes)).toBe(true);

  // 5. Resolve exact reference IDs
  const matchingManufacturers = manufacturers.filter(
    (item) => item.name === templateData.manufacturer,
  );

  const matchingAssetTypes = assetTypes.filter(
    (item) => item.name === templateData.assetType,
  );

  expect(matchingManufacturers).toHaveLength(1);
  expect(matchingAssetTypes).toHaveLength(1);

  const selectedManufacturer = matchingManufacturers[0];

  const selectedAssetType = matchingAssetTypes[0];

  expect(selectedManufacturer.active).toBe(true);
  expect(selectedAssetType.active).toBe(true);
  expect(selectedAssetType.isPallet).toBe(true);

  console.log("\n========== REFERENCE ID MAPPING ==========");

  console.table([
    {
      field: "Asset Type",
      selected: selectedAssetType.name,
      expectedId: selectedAssetType.id,
    },
    {
      field: "Manufacturer",
      selected: selectedManufacturer.name,
      expectedId: selectedManufacturer.id,
    },
  ]);

  // 6. Verify completed form
  await expect(templateName).toHaveValue(templateData.name);

  await expect(
    dialog.getByRole("radio", {
      name: "Pallet",
      exact: true,
    }),
  ).toBeChecked();

  await expect(dropdowns).toHaveCount(2);

  const actualAssetType = (await dropdowns.nth(0).innerText())
    .replace(/▼/g, "")
    .trim();

  const actualManufacturer = (await dropdowns.nth(1).innerText())
    .replace(/▼/g, "")
    .trim();

  expect(actualAssetType).toBe(templateData.assetType);

  expect(actualManufacturer).toBe(templateData.manufacturer);

  // 7. Prepare expected payload
  const expectedPayload = {
    name: templateData.name,
    assetTypeId: selectedAssetType.id,
    manufacturerId: selectedManufacturer.id,
    isPallet: true,
  };

  console.log("\n========== EXPECTED TEMPLATE PAYLOAD ==========");

  console.log(JSON.stringify(expectedPayload, null, 2));

  // 8. Locate Create Asset Template button
  const createButton = dialog.getByRole("button", {
    name: "Create Asset Template",
    exact: true,
  });

  await expect(createButton).toBeEnabled();

  expect(blockedWrites).toHaveLength(0);

  await page.screenshot({
    path: test.info().outputPath("PL-AT-05-before-submission.png"),
    fullPage: true,
  });

  // 9. Attempt Template creation
  await createButton.click();

  await expect
    .poll(() => blockedWrites.length, {
      timeout: 15000,
      message: "Expected Template creation request",
    })
    .toBeGreaterThan(0);

  // 10. Inspect intercepted request
  console.log("\n========== BLOCKED WRITE REQUESTS ==========");

  console.log(JSON.stringify(blockedWrites, null, 2));

  const templateRequest = blockedWrites.find(
    (request) =>
      request.method === "POST" &&
      request.endpoint === "/api/proxy/asset-batch-configs",
  );

  expect(
    templateRequest,
    "Expected POST to Asset Template creation endpoint",
  ).toBeDefined();

  if (!templateRequest) {
    throw new Error("Expected Template creation endpoint was not found");
  }

  expect(templateRequest.payload).not.toBeNull();

  expect(typeof templateRequest.payload).toBe("object");

  expect(Array.isArray(templateRequest.payload)).toBe(false);

  const payload = templateRequest.payload as Record<string, unknown>;

  console.log("\n========== ACTUAL TEMPLATE PAYLOAD ==========");

  console.log(JSON.stringify(payload, null, 2));

  // 11. Compare expected and actual payload properties
  const results = Object.entries(expectedPayload).map(([field, expected]) => ({
    field,
    expected,
    actual: payload[field],
    status: payload[field] === expected ? "PASS" : "FAIL",
  }));

  console.log("\n========== TEMPLATE PAYLOAD COMPARISON ==========");

  console.table(results);

  for (const [field, expected] of Object.entries(expectedPayload)) {
    expect
      .soft(payload[field], `Template payload mismatch: ${field}`)
      .toBe(expected);
  }

  // 12. Inspect additional properties
  const additionalFields = Object.keys(payload).filter(
    (field) => !Object.prototype.hasOwnProperty.call(expectedPayload, field),
  );

  console.log("\n========== ADDITIONAL PAYLOAD FIELDS ==========");

  console.table(
    additionalFields.map((field) => ({
      field,
      value: payload[field],
    })),
  );

  // 13. Inspect Cylinder-specific properties
  const cylinderFields = [
    "productId",
    "productCode",
    "capacityId",
    "valveId",
    "mfgDate",
    "lastTestDate",
    "retestDate",
    "saleableAsset",
  ];

  console.log("\n========== CYLINDER-SPECIFIC FIELDS ==========");

  console.table(
    cylinderFields.map((field) => ({
      field,
      present: Object.prototype.hasOwnProperty.call(payload, field),
      value: payload[field] ?? "(absent or null)",
    })),
  );

  // 14. Attach evidence to HTML report
  await test.info().attach("PL-AT-05-template-creation-payload", {
    body: JSON.stringify(
      {
        expectedPayload,
        actualPayload: payload,
        comparisons: results,
        blockedWrites,
      },
      null,
      2,
    ),
    contentType: "application/json",
  });

  await page.screenshot({
    path: test.info().outputPath("PL-AT-05-creation-blocked.png"),
    fullPage: true,
  });

  // 15. Verify exactly one write attempt
  expect.soft(blockedWrites).toHaveLength(1);

  // 16. Print final summary
  console.log("\n========== PL-AT-05 FINAL SUMMARY ==========");

  console.table([
    {
      endpoint: templateRequest.endpoint,
      fieldsCompared: results.length,
      matched: results.filter((item) => item.status === "PASS").length,
      mismatched: results.filter((item) => item.status === "FAIL").length,
      blockedWriteCount: blockedWrites.length,
      actualCreationBlocked: true,
    },
  ]);

  // Playwright handles browser context cleanup.
  // No redundant Cancel interactions.

  console.log("\nPL-AT-05 execution: COMPLETED");
});
