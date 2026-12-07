import { test, expect } from "@playwright/test";
import { fillSingleCylinderForm, type CylinderAssetTemplate } from "../../../helpers/cylinder-form.helper";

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
