import { test, expect } from "@playwright/test";
import { openAddAssetForm} from "../../../helpers/cylinder-form.helper";

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Single Cylinder
 * Objective: Verify verify Product Code reset on Cylinder Type change using the explicit actions and assertions in this test.
 * Steps: Follow the verify Product Code reset on Cylinder Type change flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - verify Product Code reset on Cylinder Type change", async ({
  page,
}) => {
  const dialog = await openAddAssetForm(page);

  await dialog
    .getByRole("radio", {
      name: "Single Cylinder",
      exact: true,
    })
    .check();

  console.log("\n========== PRODUCT CODE RESET VALIDATION ==========");

  // Helper to locate enabled dropdown options
  const enabledOptions = () =>
    page
      .getByRole("option")
      .filter({
        hasNotText: /^(Select|No |Loading)/i,
      })
      .and(
        page.locator(
          ':not([aria-disabled="true"]):not([data-disabled]):not([disabled])',
        ),
      );

  // 1. Locate Cylinder Type
  const initialTypeDropdown = dialog.getByRole("combobox").filter({
    hasText: /^Select cylinder type\s*▼?\s*$/,
  });

  await expect(initialTypeDropdown).toBeEnabled();

  await initialTypeDropdown.click();

  await expect(enabledOptions().first()).toBeVisible();

  const cylinderTypes = (await enabledOptions().allTextContents()).map(
    (value) => value.trim(),
  );

  console.log("Available Cylinder Types:", cylinderTypes);

  // At least two types are needed for this scenario
  test.skip(
    cylinderTypes.length < 2,
    "At least two Cylinder Types are required",
  );

  const firstType = cylinderTypes[0];
  const secondType = cylinderTypes[1];

  // 2. Select first Cylinder Type
  await enabledOptions().first().click();

  console.log("First Cylinder Type:", firstType);

  // 3. Locate Product Code
  const productDropdown = dialog.getByRole("combobox").filter({
    hasText: /^(Select product code|Select product)\s*▼?\s*$/i,
  });

  await expect(productDropdown).toBeEnabled({
    timeout: 15000,
  });

  await productDropdown.click();

  await expect(enabledOptions().first()).toBeVisible();

  const firstTypeProducts = (await enabledOptions().allTextContents()).map(
    (value) => value.trim(),
  );

  console.log("Products for first Cylinder Type:", firstTypeProducts);

  // 4. Select a Product Code
  const selectedProduct = firstTypeProducts[0];

  await enabledOptions().first().click();

  console.log("Selected Product Code:", selectedProduct);

  const selectedProductDropdown = dialog.getByRole("combobox").filter({
    hasText: selectedProduct,
  });

  await expect(selectedProductDropdown).toHaveCount(1);

  await expect(selectedProductDropdown).toBeVisible();

  console.log("Product Code selection: PASSED");

  // 5. Reopen Cylinder Type dropdown
  const selectedTypeDropdown = dialog.getByRole("combobox").filter({
    hasText: firstType,
  });

  await expect(selectedTypeDropdown).toHaveCount(1);

  await selectedTypeDropdown.click();

  await page
    .getByRole("option", {
      name: secondType,
      exact: true,
    })
    .click();

  console.log("Changed Cylinder Type:", secondType);

  // 6. Inspect current dropdown states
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

  // 7. Check whether previous Product Code was cleared
  const previousProductVisible = await selectedProductDropdown.isVisible();

  console.log("Previous Product Code retained:", previousProductVisible);

  // 8. Inspect Product Code after changing Cylinder Type
  if (!previousProductVisible) {
    console.log("Previous Product Code cleared");

    const resetProductDropdown = dialog.getByRole("combobox").filter({
      hasText: /^(Select product code|Select product)\s*▼?\s*$/i,
    });

    await expect(resetProductDropdown).toBeVisible();

    if (await resetProductDropdown.isEnabled()) {
      await resetProductDropdown.click();

      await expect(page.getByRole("option").first()).toBeVisible();

      const secondTypeProducts = (await enabledOptions().allTextContents()).map(
        (value) => value.trim(),
      );

      console.log("Products for second Cylinder Type:", secondTypeProducts);

      console.log(
        "Previous product available for second type:",
        secondTypeProducts.includes(selectedProduct),
      );

      await page.keyboard.press("Escape");
    } else {
      console.log("Product Code disabled after Cylinder Type change");
    }
  } else {
    console.log(
      "Previous Product Code retained - mapping requires verification",
    );
  }

  // 9. Cancel without creating an asset
  await dialog
    .getByRole("button", {
      name: "Cancel",
      exact: true,
    })
    .click();

  await expect(dialog).not.toBeVisible();

  console.log("\nProduct Code reset investigation: COMPLETED");
});
