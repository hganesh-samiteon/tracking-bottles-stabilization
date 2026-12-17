import { test, expect } from "@playwright/test";

import { fillPalletForm } from "../../../helpers/pallet-form.helper";

test.use({
  serviceWorkers: "block",
});

type ReferenceItem = {
  id: number;
  name: string;
  active?: boolean;
  isPallet?: boolean;
};

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Pallet
 * Objective: Verify validate Pallet creation API payload using the explicit actions and assertions in this test.
 * Steps: Follow the validate Pallet creation API payload flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The captured request payload matches the asserted contract; the intercepted request is not a persistent application change.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - validate Pallet creation API payload", async ({ page }) => {
  const capturedPayloads: Record<string, unknown>[] = [];

  const blockedWrites: string[] = [];

  // 1. Intercept and prevent all write requests
  await page.context().route("**/*", async (route) => {
    const request = route.request();
    const method = request.method();
    const url = new URL(request.url());

    if (["GET", "HEAD", "OPTIONS"].includes(method)) {
      await route.continue();
      return;
    }

    blockedWrites.push(`${method} ${url.pathname}`);

    if (method === "POST" && url.pathname === "/api/proxy/assets") {
      try {
        capturedPayloads.push(request.postDataJSON());
      } finally {
        await route.abort("blockedbyclient");
      }

      return;
    }

    await route.abort("blockedbyclient");
  });

  // 2. Register reference API listeners before navigation
  const warehouseResponsePromise = page.waitForResponse((response) => {
    const url = new URL(response.url());

    return (
      response.request().method() === "GET" &&
      url.pathname === "/api/proxy/warehouses" &&
      url.searchParams.get("limit") === "100"
    );
  });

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
      url.searchParams.get("isPallet") === "true" &&
      url.searchParams.get("active") === "true"
    );
  });

  console.log("\n========== PL-09 ==========");

  // 3. Populate complete Pallet form
  const {
    dialog,
    palletData,
    serialNumber,
    barcodeNumber,
    ownership,
    description,
  } = await fillPalletForm(page);

  // 4. Retrieve reference API responses
  const [warehouseResponse, manufacturerResponse, assetTypeResponse] =
    await Promise.all([
      warehouseResponsePromise,
      manufacturerResponsePromise,
      assetTypeResponsePromise,
    ]);

  expect(warehouseResponse.status()).toBe(200);
  expect(manufacturerResponse.status()).toBe(200);
  expect(assetTypeResponse.status()).toBe(200);

  const warehouseBody = await warehouseResponse.json();

  const manufacturerBody = await manufacturerResponse.json();

  const assetTypeBody = await assetTypeResponse.json();

  expect(warehouseBody.success).toBe(true);
  expect(manufacturerBody.success).toBe(true);
  expect(assetTypeBody.success).toBe(true);

  // 5. Extract reference data
  const warehouses: ReferenceItem[] = warehouseBody.data.warehouses;

  const manufacturers: ReferenceItem[] = manufacturerBody.data.items;

  const assetTypes: ReferenceItem[] = assetTypeBody.data.items;

  expect(Array.isArray(warehouses)).toBe(true);
  expect(Array.isArray(manufacturers)).toBe(true);
  expect(Array.isArray(assetTypes)).toBe(true);

  // 6. Resolve exact IDs from selected names
  const matchingBranches = warehouses.filter(
    (item) => item.name === palletData.branch,
  );

  const matchingManufacturers = manufacturers.filter(
    (item) => item.name === palletData.manufacturer,
  );

  const matchingAssetTypes = assetTypes.filter(
    (item) => item.name === palletData.assetType,
  );

  expect(
    matchingBranches,
    "Selected Branch must resolve to one API record",
  ).toHaveLength(1);

  expect(
    matchingManufacturers,
    "Selected Manufacturer must resolve to one API record",
  ).toHaveLength(1);

  expect(
    matchingAssetTypes,
    "Selected Asset Type must resolve to one API record",
  ).toHaveLength(1);

  const selectedBranch = matchingBranches[0];

  const selectedManufacturer = matchingManufacturers[0];

  const selectedAssetType = matchingAssetTypes[0];

  // 7. Validate reference eligibility
  expect(selectedAssetType.isPallet).toBe(true);

  expect(selectedAssetType.active).toBe(true);

  expect(selectedManufacturer.active).toBe(true);

  console.log("\n========== REFERENCE ID MAPPING ==========");

  console.table([
    {
      field: "Branch",
      selected: palletData.branch,
      expectedId: selectedBranch.id,
    },
    {
      field: "Asset Type",
      selected: palletData.assetType,
      expectedId: selectedAssetType.id,
    },
    {
      field: "Manufacturer",
      selected: palletData.manufacturer,
      expectedId: selectedManufacturer.id,
    },
  ]);

  // 8. Verify completed form before submission
  await expect(serialNumber).toHaveValue(palletData.serialNumber);

  await expect(barcodeNumber).toHaveValue(palletData.barcodeNumber);

  await expect(ownership).toHaveValue("Company");

  await expect(ownership).not.toBeEditable();

  await expect(description).toHaveValue(palletData.description);

  const dropdowns = dialog.getByRole("combobox");

  await expect(dropdowns).toHaveCount(4);

  const dropdownChecks = [
    { index: 1, expected: palletData.branch },
    { index: 2, expected: palletData.assetType },
    { index: 3, expected: palletData.manufacturer },
  ];

  for (const item of dropdownChecks) {
    const escaped = item.expected.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    await expect(dropdowns.nth(item.index)).toHaveText(
      new RegExp(`^\\s*${escaped}\\s*▼?\\s*$`),
    );
  }

  // 9. Prepare expected payload
  const expectedPayload = {
    serialNumber: palletData.serialNumber,
    barcode: palletData.barcodeNumber,

    branchId: selectedBranch.id,
    assetTypeId: selectedAssetType.id,
    manufacturerId: selectedManufacturer.id,
    isPallet: true,
    ownership: "COMPANY",
    description: palletData.description,
  };

  console.log("\n========== EXPECTED PALLET PAYLOAD ==========");

  console.log(JSON.stringify(expectedPayload, null, 2));

  // 10. Locate Create Pallet button
  const createButton = dialog.getByRole("button", {
    name: "Create Pallet",
    exact: true,
  });

  await expect(createButton).toBeEnabled();

  expect(blockedWrites).toHaveLength(0);

  // 11. Capture completed form
  await page.screenshot({
    path: test.info().outputPath("PL-09-before-submission.png"),
    fullPage: true,
  });

  // 12. Attempt Pallet creation
  await createButton.click();

  // 13. Wait for intercepted creation request
  await expect
    .poll(() => capturedPayloads.length, {
      timeout: 15000,
      message: "Expected Pallet creation request to be generated",
    })
    .toBeGreaterThan(0);

  const payload = capturedPayloads[0];

  expect(payload).toBeTruthy();

  console.log("\n========== ACTUAL PALLET PAYLOAD ==========");

  console.log(JSON.stringify(payload, null, 2));

  // 14. Compare expected and actual properties
  const results = Object.entries(expectedPayload).map(([field, expected]) => ({
    field,
    expected,
    actual: payload[field],
    status: payload[field] === expected ? "PASS" : "FAIL",
  }));

  console.log("\n========== PALLET PAYLOAD COMPARISON ==========");

  console.table(results);

  for (const [field, expected] of Object.entries(expectedPayload)) {
    expect.soft(payload[field], `Payload mismatch: ${field}`).toBe(expected);
  }

  // 15. Inspect Pallet classification
  console.log("\n========== PALLET CLASSIFICATION ==========");

  console.table([
    {
      selectedAssetType: selectedAssetType.name,
      expectedAssetTypeId: selectedAssetType.id,
      actualAssetTypeId: payload.assetTypeId,
      referenceIsPallet: selectedAssetType.isPallet,
      payloadIsPallet: payload.isPallet ?? "(not supplied)",
    },
  ]);

  // 16. Inspect Cylinder-specific properties
  const cylinderSpecificFields = [
    "productCode",
    "capacityId",
    "valveId",
    "mfgDate",
    "lastTestDate",
    "retestDate",
    "saleableAsset",
  ];

  const cylinderFieldResults = cylinderSpecificFields.map((field) => ({
    field,
    present: Object.prototype.hasOwnProperty.call(payload, field),
    value: payload[field] ?? "(not supplied or null)",
  }));

  console.log("\n========== CYLINDER-SPECIFIC FIELD INSPECTION ==========");

  console.table(cylinderFieldResults);

  // 17. Inspect additional payload properties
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

  // 18. Attach payload evidence to HTML report
  await test.info().attach("PL-09-pallet-payload", {
    body: JSON.stringify(
      {
        expectedPayload,
        actualPayload: payload,
        comparisons: results,
        cylinderFieldResults,
        blockedWrites,
      },
      null,
      2,
    ),
    contentType: "application/json",
  });

  // 19. Capture intercepted submission state
  await page.screenshot({
    path: test.info().outputPath("PL-09-creation-request-blocked.png"),
    fullPage: true,
  });

  // 20. Close without saving
  if (await dialog.isVisible()) {
    await dialog
      .getByRole("button", {
        name: "Cancel",
        exact: true,
      })
      .click();

    await expect(dialog).not.toBeVisible();
  }

  // 21. Verify exactly one creation request
  expect.soft(capturedPayloads).toHaveLength(1);

  expect.soft(blockedWrites).toEqual(["POST /api/proxy/assets"]);

  // 22. Print final summary
  console.log("\n========== PL-09 FINAL SUMMARY ==========");

  console.table([
    {
      fieldsCompared: results.length,
      matched: results.filter((item) => item.status === "PASS").length,
      mismatched: results.filter((item) => item.status === "FAIL").length,
      creationRequests: capturedPayloads.length,
      blockedWriteCount: blockedWrites.length,
      actualCreationBlocked: true,
    },
  ]);

  console.log("Blocked writes:", blockedWrites);

  console.log("\nPL-09 execution: COMPLETED");
});
