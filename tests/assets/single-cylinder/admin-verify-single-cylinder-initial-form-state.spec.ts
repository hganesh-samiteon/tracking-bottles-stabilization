import { test, expect } from "@playwright/test";
import { openAddAssetForm} from "../../../helpers/cylinder-form.helper";

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Single Cylinder
 * Objective: Verify verify Single Cylinder initial form state using the explicit actions and assertions in this test.
 * Steps: Follow the verify Single Cylinder initial form state flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - verify Single Cylinder initial form state", async ({ page }) => {
  const dialog = await openAddAssetForm(page);

  console.log("\n========== SINGLE CYLINDER INITIAL STATE ==========");

  // 1. Verify default Add Method
  await expect(
    dialog.getByRole("radio", {
      name: "Bulk Upload",
      exact: true,
    }),
  ).toBeChecked();

  console.log("Default Add Method: Bulk Upload - PASSED");

  // 2. Select Single Cylinder
  const singleCylinderRadio = dialog.getByRole("radio", {
    name: "Single Cylinder",
    exact: true,
  });

  await singleCylinderRadio.check();

  await expect(singleCylinderRadio).toBeChecked();

  console.log("Single Cylinder selection: PASSED");

  // 3. Verify modal heading
  await expect(
    dialog.getByRole("heading", {
      name: "Create Cylinder",
      exact: true,
    }),
  ).toBeVisible();

  console.log("Modal heading: PASSED");

  // 4. Verify mandatory field labels
  const mandatoryFields = [
    "Serial Number",
    "Barcode Number",
    "Branch",
    "Cylinder Type",
    "Product Code",
    "Manufacturer",
    "Capacity",
    "Valve Size",
    "Ownership",
    "Manufacture Date",
    "Latest Test Date",
    "Retest Due Date",
  ];

  for (const field of mandatoryFields) {
    const fieldLabel = dialog.getByText(new RegExp(`^${field}\\s*\\*$`));

    await expect(fieldLabel).toBeVisible();

    console.log(`${field}: Required indicator - PASSED`);
  }

  // 5. Verify optional field labels
  for (const field of ["Asset Template", "Description"]) {
    await expect(
      dialog.getByText(field, {
        exact: true,
      }),
    ).toBeVisible();

    console.log(`${field}: Visible - PASSED`);
  }

  // 6. Verify Ownership default and read-only state
  const ownershipInput = dialog.locator("input[readonly]");

  await expect(ownershipInput).toHaveCount(1);

  await expect(ownershipInput).toHaveValue("Company");

  await expect(ownershipInput).not.toBeEditable();

  console.log("Ownership default: Company - PASSED");
  console.log("Ownership read-only: PASSED");

  // 7. Verify Saleable Cylinder default
  const saleableCheckbox = dialog.getByRole("checkbox");

  await expect(saleableCheckbox).toBeChecked();

  console.log("Saleable Cylinder default: Checked - PASSED");

  // 8. Verify Product Code dependency
  const productCodeDropdown = dialog.getByRole("combobox").filter({
    hasText: "Select cylinder type first",
  });

  await expect(productCodeDropdown).toBeVisible();

  await expect(productCodeDropdown).toBeDisabled();

  console.log("Product Code initially disabled: PASSED");

  // 9. Verify date fields
  const dateInputs = dialog.getByPlaceholder("MM/DD/YYYY");

  await expect(dateInputs).toHaveCount(3);

  for (let i = 0; i < 3; i++) {
    await expect(dateInputs.nth(i)).toHaveValue("");
    await expect(dateInputs.nth(i)).toBeEditable();
  }

  console.log("Three empty editable date fields: PASSED");

  // 10. Verify default Filled Status information
  await expect(
    dialog.getByText(
      /New cylinders are created with an Empty filled status by default/,
    ),
  ).toBeVisible();

  console.log("Default Empty status information: PASSED");

  // 11. Verify Create Cylinder button
  const createButton = dialog.getByRole("button", {
    name: "Create Cylinder",
    exact: true,
  });

  await expect(createButton).toBeVisible();
  await expect(createButton).toBeEnabled();

  console.log("Create Cylinder button: PASSED");

  // 12. Cancel without creating an asset
  await dialog
    .getByRole("button", {
      name: "Cancel",
      exact: true,
    })
    .click();

  await expect(dialog).not.toBeVisible();

  console.log("Cancel functionality: PASSED");

  console.log("\nSingle Cylinder initial state: PASSED");
});
