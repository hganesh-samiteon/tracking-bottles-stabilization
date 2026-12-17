import { test, expect } from "@playwright/test";
import { fillSingleCylinderForm} from "../../../helpers/cylinder-form.helper";

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Single Cylinder
 * Objective: Verify verify complete Single Cylinder form population using the explicit actions and assertions in this test.
 * Steps: Follow the verify complete Single Cylinder form population flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - verify complete Single Cylinder form population", async ({
  page,
}) => {
  const { dialog, cylinderData } = await fillSingleCylinderForm(page);

  console.log("\n========== COMPLETE CYLINDER TEST DATA ==========");

  console.table(cylinderData);

  // Verify final form state
  await expect(
    dialog.getByRole("button", {
      name: "Create Cylinder",
      exact: true,
    }),
  ).toBeEnabled();

  await expect(dialog).toBeVisible();

  // Capture completed form
  await page.screenshot({
    path: test.info().outputPath("completed-single-cylinder-form.png"),
    fullPage: true,
  });

  console.log("Complete form population: PASSED");

  // Cancel without saving
  await dialog
    .getByRole("button", {
      name: "Cancel",
      exact: true,
    })
    .click();

  await expect(dialog).not.toBeVisible();

  console.log("Cancel without creation: PASSED");

  console.log("\nSingle Cylinder form population: COMPLETED");
});
