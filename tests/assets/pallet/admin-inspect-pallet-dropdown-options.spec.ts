import { test, expect } from "@playwright/test";

import { openAddAssetForm } from "../../../helpers/cylinder-form.helper";

test.use({
  serviceWorkers: "block",
});

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Pallet
 * Objective: Verify inspect Pallet dropdown options and APIs using the explicit actions and assertions in this test.
 * Steps: Follow the inspect Pallet dropdown options and APIs flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - inspect Pallet dropdown options and APIs", async ({ page }) => {
  const blockedWrites: string[] = [];

  const apiResponses: {
    endpoint: string;
    status: number;
    body: unknown;
  }[] = [];

  // 1. Prevent all write requests
  await page.context().route("**/*", async (route) => {
    const request = route.request();

    if (["GET", "HEAD", "OPTIONS"].includes(request.method())) {
      await route.continue();
      return;
    }

    blockedWrites.push(
      `${request.method()} ${new URL(request.url()).pathname}`,
    );

    await route.abort("blockedbyclient");
  });

  // 2. Capture relevant API responses
  const pendingResponses: Promise<void>[] = [];

  page.on("response", (response) => {
    const url = new URL(response.url());

    const relevantEndpoint =
      /\/api\/proxy\/(warehouses|branches|asset-types|manufacturers|asset-batch-configs)(\/|$)/.test(
        url.pathname,
      );

    if (response.request().method() !== "GET" || !relevantEndpoint) {
      return;
    }

    const capture = async () => {
      let body: unknown;

      try {
        body = await response.json();
      } catch {
        body = "(Non-JSON response)";
      }

      apiResponses.push({
        endpoint: url.pathname + url.search,
        status: response.status(),
        body,
      });
    };

    pendingResponses.push(capture());
  });

  // 3. Open Pallet creation form
  const dialog = await openAddAssetForm(page);

  await dialog
    .getByRole("radio", {
      name: "Pallet",
      exact: true,
    })
    .check();

  await expect(
    dialog.getByRole("heading", {
      name: "Create Pallet",
      exact: true,
    }),
  ).toBeVisible();

  console.log("\n========== PL-05 ==========");

  // 4. Locate dropdown fields
  const dropdowns = dialog.getByRole("combobox");

  await expect(dropdowns).toHaveCount(4);

  const scenarios = [
    {
      field: "Asset Template",
      index: 0,
      optional: true,
    },
    {
      field: "Branch",
      index: 1,
      optional: false,
    },
    {
      field: "Asset Type",
      index: 2,
      optional: false,
    },
    {
      field: "Manufacturer",
      index: 3,
      optional: false,
    },
  ];

  const dropdownResults: {
    field: string;
    placeholder: string;
    enabled: boolean;
    options: string[];
    optionCount: number;
    status: string;
  }[] = [];

  // 5. Inspect each dropdown
  for (const scenario of scenarios) {
    const dropdown = dropdowns.nth(scenario.index);

    await expect(dropdown).toBeVisible();

    // Wait until loading text disappears
    await expect(dropdown).not.toContainText(/loading/i, {
      timeout: 15000,
    });

    const placeholder = (await dropdown.innerText()).replace(/▼/g, "").trim();

    if (!scenario.optional) {
      await expect(dropdown).toBeEnabled({
        timeout: 15000,
      });
    }

    const enabled = await dropdown.isEnabled();

    console.log(`\n========== ${scenario.field.toUpperCase()} ==========`);

    console.log("Placeholder:", placeholder);
    console.log("Enabled:", enabled);

    // Handle unavailable optional templates
    if (!enabled && scenario.optional) {
      dropdownResults.push({
        field: scenario.field,
        placeholder,
        enabled,
        options: [],
        optionCount: 0,
        status: "UNAVAILABLE",
      });

      console.log("Optional dropdown currently unavailable.");

      continue;
    }

    // 6. Open dropdown
    await dropdown.click();

    const listbox = page.getByRole("listbox");

    await expect(listbox).toBeVisible();

    const options = listbox.getByRole("option");

    await expect(options.first()).toBeVisible({
      timeout: 15000,
    });

    const optionDetails = await options.evaluateAll((elements) =>
      elements.map((element) => ({
        text: element.textContent?.trim() || "",
        disabled:
          element.hasAttribute("disabled") ||
          element.hasAttribute("data-disabled") ||
          element.getAttribute("aria-disabled") === "true",
      })),
    );

    console.table(optionDetails);

    // Exclude placeholders and unavailable options
    const availableOptions = optionDetails
      .filter(
        (option) =>
          !option.disabled &&
          option.text !== "" &&
          !/^(select|no |loading)/i.test(option.text),
      )
      .map((option) => option.text);

    if (!scenario.optional) {
      expect
        .soft(
          availableOptions.length,
          `${scenario.field} must have selectable options`,
        )
        .toBeGreaterThan(0);
    }

    dropdownResults.push({
      field: scenario.field,
      placeholder,
      enabled,
      options: availableOptions,
      optionCount: availableOptions.length,
      status: availableOptions.length > 0 ? "AVAILABLE" : "EMPTY",
    });

    console.log("Available options:", availableOptions);

    // 7. Capture dropdown evidence
    await page.screenshot({
      path: test
        .info()
        .outputPath(
          `PL-05-${scenario.field.toLowerCase().replace(/\s+/g, "-")}.png`,
        ),
      fullPage: true,
    });

    // 8. Close dropdown without selecting an option
    await page.keyboard.press("Escape");

    await expect(listbox).not.toBeVisible();

    await expect(dialog).toBeVisible();
  }

  // 9. Wait for captured response bodies
  await Promise.all(pendingResponses);

  console.log("\n========== PALLET REFERENCE API SUMMARY ==========");

  console.table(
    apiResponses.map((response) => ({
      endpoint: response.endpoint,
      status: response.status,
    })),
  );

  // 10. Print relevant API response bodies
  for (const response of apiResponses) {
    console.log(`\n========== API: ${response.endpoint} ==========`);

    console.log("Status:", response.status);

    console.log(JSON.stringify(response.body, null, 2));

    expect
      .soft(response.status, `${response.endpoint} should respond successfully`)
      .toBe(200);
  }

  // 11. Print final dropdown results
  console.log("\n========== PL-05 DROPDOWN SUMMARY ==========");

  console.table(
    dropdownResults.map((result) => ({
      field: result.field,
      placeholder: result.placeholder,
      enabled: result.enabled,
      optionCount: result.optionCount,
      options: result.options.join(" | "),
      status: result.status,
    })),
  );

  // 12. Confirm fields remain unselected
  await expect(dropdowns.nth(1)).toHaveText(/^Select branch\s*▼?\s*$/i);

  await expect(dropdowns.nth(2)).toHaveText(/^Select asset type\s*▼?\s*$/i);

  await expect(dropdowns.nth(3)).toHaveText(/^Select manufacturer\s*▼?\s*$/i);

  // 13. Save API evidence as JSON
  await test.info().attach("PL-05-pallet-reference-data", {
    body: JSON.stringify(
      {
        dropdowns: dropdownResults,
        apiResponses,
      },
      null,
      2,
    ),
    contentType: "application/json",
  });

  // 14. Cancel without saving
  await dialog
    .getByRole("button", {
      name: "Cancel",
      exact: true,
    })
    .click();

  await expect(dialog).not.toBeVisible();

  // 15. Verify no creation request was generated
  const creationRequests = blockedWrites.filter(
    (request) => request === "POST /api/proxy/assets",
  );

  expect(creationRequests).toHaveLength(0);

  console.log("Blocked writes:", blockedWrites);

  console.log("\nPL-05 execution: COMPLETED");
});
