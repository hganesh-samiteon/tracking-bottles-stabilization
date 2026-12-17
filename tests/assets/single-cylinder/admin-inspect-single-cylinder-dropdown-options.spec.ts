import { test, expect } from "@playwright/test";
import { openAddAssetForm} from "../../../helpers/cylinder-form.helper";

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Single Cylinder
 * Objective: Verify inspect Single Cylinder dropdown options using the explicit actions and assertions in this test.
 * Steps: Follow the inspect Single Cylinder dropdown options flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - inspect Single Cylinder dropdown options", async ({ page }) => {
  const dialog = await openAddAssetForm(page);

  const apiCalls: {
    method: string;
    endpoint: string;
    status: number;
  }[] = [];

  // Capture API responses
  page.on("response", (response) => {
    const url = new URL(response.url());

    if (url.pathname.startsWith("/api/proxy/")) {
      apiCalls.push({
        method: response.request().method(),
        endpoint: url.pathname + url.search,
        status: response.status(),
      });
    }
  });

  await dialog
    .getByRole("radio", {
      name: "Single Cylinder",
      exact: true,
    })
    .check();

  console.log("\n========== SINGLE CYLINDER DROPDOWNS ==========");

  await expect(
    dialog.getByText("Loading templates…", {
      exact: true,
    }),
  ).not.toBeVisible({
    timeout: 15000,
  });

  // Dropdowns to inspect
  const dropdowns = [
    {
      name: "Asset Template",
      placeholder: "Select Asset Template",
    },
    {
      name: "Branch",
      placeholder: "Select branch",
    },
    {
      name: "Cylinder Type",
      placeholder: "Select cylinder type",
    },
    {
      name: "Manufacturer",
      placeholder: "Select manufacturer",
    },
    {
      name: "Capacity",
      placeholder: "Select capacity",
    },
    {
      name: "Valve Size",
      placeholder: "Select valve size",
    },
  ];

  const dropdownResults: {
    field: string;
    enabled: boolean;
    optionCount: number;
    options: string[];
  }[] = [];

  for (const field of dropdowns) {
    console.log(`\n========== ${field.name.toUpperCase()} ==========`);

    const dropdown = dialog.getByRole("combobox").filter({
      hasText: new RegExp(`^${field.placeholder}\\s*▼?\\s*$`),
    });

    await expect(dropdown).toHaveCount(1);

    const enabled = await dropdown.isEnabled();

    console.log("Enabled:", enabled);

    if (!enabled) {
      dropdownResults.push({
        field: field.name,
        enabled: false,
        optionCount: 0,
        options: [],
      });

      continue;
    }

    // Open dropdown
    await dropdown.click();

    const options = page.getByRole("option");

    // Temporary observation window for discovery
    await page.waitForTimeout(700);

    const optionValues = (await options.allTextContents()).map((value) =>
      value.trim(),
    );

    console.log("Option count:", optionValues.length);
    console.log("Available options:", optionValues);

    dropdownResults.push({
      field: field.name,
      enabled,
      optionCount: optionValues.length,
      options: optionValues,
    });

    // Close dropdown without selecting a value
    await page.keyboard.press("Escape");

    await expect(dialog).toBeVisible();
  }

  // Verify Product Code initial dependency
  const productCodeDropdown = dialog.getByRole("combobox").filter({
    hasText: "Select cylinder type first",
  });

  await expect(productCodeDropdown).toBeVisible();

  await expect(productCodeDropdown).toBeDisabled();

  console.log("\nProduct Code initially disabled: PASSED");

  // Print consolidated results
  console.log("\n========== DROPDOWN SUMMARY ==========");

  console.table(
    dropdownResults.map((result) => ({
      field: result.field,
      enabled: result.enabled,
      optionCount: result.optionCount,
    })),
  );

  console.log("\n========== COMPLETE DROPDOWN DATA ==========");

  console.log(JSON.stringify(dropdownResults, null, 2));

  console.log("\n========== API CALLS ==========");

  console.table(apiCalls);

  // Close modal without creating an asset
  await dialog
    .getByRole("button", {
      name: "Cancel",
      exact: true,
    })
    .click();

  await expect(dialog).not.toBeVisible();

  console.log("\nSingle Cylinder dropdown inspection: COMPLETED");
});
