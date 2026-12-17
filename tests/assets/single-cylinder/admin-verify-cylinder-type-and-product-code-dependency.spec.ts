import { test, expect } from "@playwright/test";
import { openAddAssetForm} from "../../../helpers/cylinder-form.helper";

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Single Cylinder
 * Objective: Verify verify Cylinder Type and Product Code dependency using the explicit actions and assertions in this test.
 * Steps: Follow the verify Cylinder Type and Product Code dependency flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - verify Cylinder Type and Product Code dependency", async ({
  page,
}) => {
  const dialog = await openAddAssetForm(page);

  await dialog
    .getByRole("radio", {
      name: "Single Cylinder",
      exact: true,
    })
    .check();

  console.log("\n========== CYLINDER TYPE PRODUCT CODE DEPENDENCY ==========");

  // 1. Locate Cylinder Type dropdown
  const cylinderTypeDropdown = dialog.getByRole("combobox").filter({
    hasText: /^Select cylinder type\s*▼?\s*$/,
  });

  await expect(cylinderTypeDropdown).toHaveCount(1);
  await expect(cylinderTypeDropdown).toBeEnabled();

  // 2. Verify Product Code is initially disabled
  const initialProductDropdown = dialog.getByRole("combobox").filter({
    hasText: /^Select cylinder type first\s*▼?\s*$/,
  });

  await expect(initialProductDropdown).toBeVisible();
  await expect(initialProductDropdown).toBeDisabled();

  console.log("Initial Product Code disabled: PASSED");

  // 3. Capture supporting API responses
  const apiCalls: {
    method: string;
    endpoint: string;
    status: number;
  }[] = [];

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

  // 4. Open Cylinder Type dropdown
  await cylinderTypeDropdown.click();

  const cylinderOptions = page.getByRole("option");

  await expect(cylinderOptions.first()).toBeVisible();

  const availableTypes = (await cylinderOptions.allTextContents()).map(
    (value) => value.trim(),
  );

  console.log("\nAvailable Cylinder Types:");
  console.log(availableTypes);

  // 5. Find an enabled Cylinder Type option
  const enabledTypes = cylinderOptions
    .filter({
      hasNotText: /^(Select|No |Loading)/i,
    })
    .and(
      page.locator(
        ':not([aria-disabled="true"]):not([data-disabled]):not([disabled])',
      ),
    );

  await expect(enabledTypes.first()).toBeVisible();

  const selectedType = (await enabledTypes.first().innerText()).trim();

  await enabledTypes.first().click();

  console.log("\nSelected Cylinder Type:", selectedType);

  // 6. Verify selected Cylinder Type is displayed
  await expect(
    dialog
      .getByRole("combobox")
      .filter({
        hasText: selectedType,
      })
      .first(),
  ).toBeVisible();

  // 7. Inspect Product Code after Cylinder Type selection
  await expect(initialProductDropdown).not.toBeVisible();

  console.log("Initial Product Code placeholder removed: PASSED");

  // Inspect current dropdown states
  const dropdownStates = await dialog
    .getByRole("combobox")
    .evaluateAll((elements) =>
      elements.map((element) => ({
        text: element.textContent?.trim(),
        disabled:
          element.hasAttribute("disabled") ||
          element.getAttribute("aria-disabled") === "true",
      })),
    );

  console.log("\n========== UPDATED DROPDOWN STATES ==========");

  console.table(dropdownStates);

  // 8. Inspect the Product Code dropdown
  const productDropdown = dialog.getByRole("combobox").filter({
    hasText: /^(Select product code|Select product)\s*▼?\s*$/i,
  });

  await expect(productDropdown).toHaveCount(1);

  await expect(productDropdown).toBeEnabled({
    timeout: 15000,
  });

  console.log("Product Code enabled: PASSED");

  await productDropdown.click();

  const productOptions = page.getByRole("option");

  await expect(productOptions.first()).toBeVisible();

  const availableProducts = (await productOptions.allTextContents()).map(
    (value) => value.trim(),
  );

  console.log("\n========== AVAILABLE PRODUCT CODES ==========");

  console.log(availableProducts);

  console.log("Product option count:", availableProducts.length);

  await page.keyboard.press("Escape");

  // 9. Print captured API responses
  console.log("\n========== SUPPORTING API CALLS ==========");

  console.table(apiCalls);

  // 10. Cancel without creating an asset
  await dialog
    .getByRole("button", {
      name: "Cancel",
      exact: true,
    })
    .click();

  await expect(dialog).not.toBeVisible();

  console.log("\nCylinder Type and Product Code dependency: PASSED");
});
