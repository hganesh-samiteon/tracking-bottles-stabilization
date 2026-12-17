import { test, expect } from "@playwright/test";

import { openAddAssetForm } from "../../helpers/cylinder-form.helper";

test.use({
  serviceWorkers: "block",
});

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Assets
 * Objective: Verify Inspect all Asset List filters using the explicit actions and assertions in this test.
 * Steps: Follow the Inspect all Asset List filters flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - Inspect all Asset List filters", async ({ page }) => {
  test.setTimeout(90000);

  const blockedWrites: string[] = [];

  const assetResponses: {
    endpoint: string;
    params: Record<string, string>;
    status: number;
    body: unknown;
  }[] = [];

  // 1. Protect application data
  await page.context().route("**/*", async (route) => {
    const request = route.request();
    const method = request.method();

    if (["GET", "HEAD", "OPTIONS"].includes(method)) {
      await route.continue();
      return;
    }

    const url = new URL(request.url());

    blockedWrites.push(`${method} ${url.pathname}`);

    await route.abort("blockedbyclient");
  });

  // 2. Capture Asset List API responses
  page.on("response", async (response) => {
    const url = new URL(response.url());

    if (
      response.request().method() === "GET" &&
      url.origin === "https://bighorn-bottling.vercel.app" &&
      url.pathname === "/api/proxy/assets"
    ) {
      let body: unknown;

      try {
        body = await response.json();
      } catch {
        body = null;
      }

      assetResponses.push({
        endpoint: url.pathname,
        params: Object.fromEntries(url.searchParams.entries()),
        status: response.status(),
        body,
      });
    }
  });

  // 3. Use our existing navigation helper
  const dialog = await openAddAssetForm(page);

  await dialog
    .getByRole("button", {
      name: "Cancel",
      exact: true,
    })
    .click();

  await expect(dialog).toHaveCount(0);

  const main = page.getByRole("main");

  await expect(main).toBeVisible();

  const table = main.getByRole("table");

  await expect(table).toBeVisible();

  await expect.poll(() => assetResponses.length).toBeGreaterThan(0);

  // 4. Inspect the complete Asset List screen
  console.log("\n========== ASSET LIST SCREEN ==========");

  console.log(await main.ariaSnapshot());

  // 5. Inspect table headers
  const headers = await table.getByRole("columnheader").allTextContents();

  console.log("\n========== TABLE HEADERS ==========");

  console.log(headers);

  // 6. Inspect visible buttons
  const buttons = main.getByRole("button");

  const buttonDetails = [];

  for (const button of await buttons.all()) {
    if (!(await button.isVisible())) {
      continue;
    }

    buttonDetails.push({
      text: (await button.innerText()).trim(),
      ariaLabel: await button.getAttribute("aria-label"),
      title: await button.getAttribute("title"),
      enabled: await button.isEnabled(),
    });
  }

  console.log("\n========== AVAILABLE BUTTONS ==========");

  console.table(buttonDetails);

  // 7. Inspect input fields
  const inputs = await main.locator("input").evaluateAll((elements) =>
    elements.map((element) => {
      const input = element as HTMLInputElement;

      return {
        type: input.type,
        name: input.name,
        placeholder: input.placeholder,
        value: input.value,
        disabled: input.disabled,
        ariaLabel: input.getAttribute("aria-label"),
      };
    }),
  );

  console.log("\n========== INPUT FIELDS ==========");

  console.table(inputs);

  // 8. Open and inspect Filters panel
  const filtersButton = main.getByRole("button", {
    name: "Filters",
    exact: true,
  });

  await expect(filtersButton).toBeEnabled();

  await filtersButton.click();

  console.log("\n========== EXPANDED FILTER PANEL ==========");

  console.log(await page.locator("body").ariaSnapshot());

  // Wait for additional filter dropdowns
  await expect
    .poll(() => page.getByRole("combobox").filter({ visible: true }).count(), {
      timeout: 10000,
    })
    .toBeGreaterThan(1);

  const dropdowns = page.getByRole("combobox").filter({ visible: true });

  const dropdownCount = await dropdowns.count();

  console.log("\n========== DROPDOWN COUNT ==========");

  console.log(dropdownCount);

  const dropdownDetails = [];

  for (let index = 0; index < dropdownCount; index++) {
    const dropdown = dropdowns.nth(index);

    if (!(await dropdown.isVisible())) {
      continue;
    }

    const text = (await dropdown.innerText()).trim();

    const ariaLabel = await dropdown.getAttribute("aria-label");

    const labelledBy = await dropdown.getAttribute("aria-labelledby");

    const enabled = await dropdown.isEnabled();

    const tagName = await dropdown.evaluate((element) =>
      element.tagName.toLowerCase(),
    );

    const detail = {
      index,
      text,
      ariaLabel,
      labelledBy,
      enabled,
      tagName,
      options: [] as string[],
    };

    if (!enabled) {
      dropdownDetails.push(detail);
      continue;
    }

    console.log(`\nInspecting dropdown ${index}: ${text}`);

    // Native HTML dropdown
    if (tagName === "select") {
      detail.options = await dropdown.locator("option").allTextContents();
    } else {
      // Custom dropdown
      await dropdown.click();

      const visibleOptions = page.getByRole("option").filter({ visible: true });

      try {
        await expect
          .poll(async () => visibleOptions.count(), { timeout: 5000 })
          .toBeGreaterThan(0);

        detail.options = await visibleOptions.allTextContents();
      } catch {
        console.log("No accessible option elements detected.");

        console.log(await page.locator("body").ariaSnapshot());
      }

      // Close dropdown without selecting anything
      await page.keyboard.press("Escape");
    }

    dropdownDetails.push(detail);

    console.log("Options:", detail.options);
  }

  console.log("\n========== COMPLETE FILTER INVENTORY ==========");

  console.log(JSON.stringify(dropdownDetails, null, 2));

  console.log("\n========== FILTER PANEL BUTTONS ==========");

  const filterButtons = await page
    .getByRole("button")
    .filter({ visible: true })
    .allTextContents();

  console.log(filterButtons.map((text) => text.trim()).filter(Boolean));

  console.log("\n========== FILTER CHECKBOXES ==========");

  const checkboxes = page.getByRole("checkbox").filter({ visible: true });

  for (const checkbox of await checkboxes.all()) {
    console.log({
      snapshot: await checkbox.ariaSnapshot(),
      checked: await checkbox.isChecked(),
      enabled: await checkbox.isEnabled(),
    });
  }

  console.log("\n========== FILTER RADIO BUTTONS ==========");

  const radios = page.getByRole("radio").filter({ visible: true });

  for (const radio of await radios.all()) {
    console.log({
      snapshot: await radio.ariaSnapshot(),
      checked: await radio.isChecked(),
      enabled: await radio.isEnabled(),
    });
  }

  // 9. Inspect the baseline API response
  const latestResponse = assetResponses[assetResponses.length - 1];

  console.log("\n========== ASSET LIST API ==========");

  console.log("Endpoint:", latestResponse.endpoint);
  console.log("HTTP status:", latestResponse.status);
  console.log("Query parameters:", latestResponse.params);

  // Limit output to response structure and one record
  const responseBody = latestResponse.body as {
    success?: boolean;
    data?: {
      assets?: Record<string, unknown>[];
      pagination?: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
      };
      lastSyncedAt?: unknown;
      displayCounts?: unknown;
    };
  } | null;

  console.log("\n========== API RESPONSE STRUCTURE ==========");

  console.log({
    rootKeys: Object.keys(responseBody ?? {}),
    dataKeys: Object.keys(responseBody?.data ?? {}),
    success: responseBody?.success,
    assetCount: responseBody?.data?.assets?.length,
    pagination: responseBody?.data?.pagination,
    displayCounts: responseBody?.data?.displayCounts,
  });

  const assets = responseBody?.data?.assets ?? [];

  expect(assets.length).toBeGreaterThan(0);

  console.log("\n========== SAMPLE ASSET RECORD ==========");

  console.log(JSON.stringify(assets[0], null, 2));

  console.log("\n========== ASSET PROPERTY NAMES ==========");

  console.log(Object.keys(assets[0]));

  console.log("\n========== SAMPLE CYLINDER ==========");

  console.log(
    JSON.stringify(
      assets.find((asset) => asset.isPallet === false) ?? null,
      null,
      2,
    ),
  );

  console.log("\n========== SAMPLE PALLET ==========");

  console.log(
    JSON.stringify(
      assets.find((asset) => asset.isPallet === true) ?? null,
      null,
      2,
    ),
  );

  // 10. Save inspection evidence
  await test.info().attach("asset-list-filter-inventory", {
    body: JSON.stringify(
      {
        headers,
        buttonDetails,
        inputs,
        dropdownDetails,
        apiResponses: assetResponses,
        blockedWrites,
      },
      null,
      2,
    ),
    contentType: "application/json",
  });

  await page.screenshot({
    path: test.info().outputPath("asset-list-filter-inspection.png"),
    fullPage: true,
  });

  // 11. Verify read-only execution
  expect(latestResponse.status).toBe(200);

  expect(blockedWrites).toHaveLength(0);

  console.log("\n========== INSPECTION SUMMARY ==========");

  console.table([
    {
      dropdowns: dropdownCount,
      inspectedDropdowns: dropdownDetails.length,
      tableColumns: headers.length,
      assetApiResponses: assetResponses.length,
      blockedWrites: blockedWrites.length,
    },
  ]);

  console.log("Asset List inspection: COMPLETED");
});
