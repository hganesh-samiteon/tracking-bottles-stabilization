import { test, expect } from "@playwright/test";
import {
  fillSingleCylinderForm,
} from "../../../helpers/cylinder-form.helper";

test.use({
  serviceWorkers: "block",
});

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Single Cylinder
 * Objective: Verify investigate automatic Retest Due Date calculation using the explicit actions and assertions in this test.
 * Steps: Follow the investigate automatic Retest Due Date calculation flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - investigate automatic Retest Due Date calculation", async ({
  page,
}) => {
  // Prevent accidental creation or modification of records
  await page.context().route("**/*", async (route) => {
    const method = route.request().method();

    if (["GET", "HEAD", "OPTIONS"].includes(method)) {
      await route.continue();
      return;
    }

    await route.abort("blockedbyclient");
  });

  const { dialog, cylinderData } = await fillSingleCylinderForm(page, {
    skipDates: ["latestTest", "retest"],
  });

  const dateInputs = dialog.getByPlaceholder("MM/DD/YYYY");

  await expect(dateInputs).toHaveCount(3);

  const manufactureDate = dateInputs.nth(0);
  const latestTestDate = dateInputs.nth(1);
  const retestDueDate = dateInputs.nth(2);

  console.log("\n========== INITIAL DATE VALUES ==========");

  console.table({
    cylinderType: cylinderData.cylinderType,
    manufactureDate: await manufactureDate.inputValue(),
    latestTestDate: await latestTestDate.inputValue(),
    retestDueDate: await retestDueDate.inputValue(),
  });

  const scenarios = [
    {
      id: "SC-DT-10",
      latest: "01/15/2020",
      predictedRetest: "01/15/2025",
    },
    {
      id: "SC-DT-11",
      latest: "06/20/2022",
      predictedRetest: "06/20/2027",
    },
    {
      id: "SC-DT-12",
      latest: "01/15/2025",
      predictedRetest: "01/15/2030",
    },
    {
      id: "SC-DT-13",
      latest: "03/10/2026",
      predictedRetest: "03/10/2031",
    },
  ];

  const results = [];

  // Investigate automatic date calculation
  for (const scenario of scenarios) {
    const previousRetest = await retestDueDate.inputValue();

    await latestTestDate.fill(scenario.latest);
    await latestTestDate.blur();

    await expect(latestTestDate).toHaveValue(scenario.latest);

    // Temporary observation window
    await page.waitForTimeout(700);

    const actualRetest = await retestDueDate.inputValue();

    results.push({
      testId: scenario.id,
      latestTestDate: scenario.latest,
      previousRetest,
      predictedRetest: scenario.predictedRetest,
      actualRetest,
      autoUpdated: actualRetest !== previousRetest,
      matchesFiveYearRule: actualRetest === scenario.predictedRetest,
    });

    console.log(`\n========== ${scenario.id} ==========`);

    console.log("Latest Test:", scenario.latest);
    console.log("Previous Retest:", previousRetest);
    console.log("Actual Retest:", actualRetest);
  }

  console.log("\n========== RETEST CALCULATION SUMMARY ==========");

  console.table(results);

  // Investigate clearing Latest Test Date
  console.log("\n========== SC-DT-14 ==========");

  const retestBeforeClear = await retestDueDate.inputValue();

  await latestTestDate.clear();
  await latestTestDate.blur();

  await expect(latestTestDate).toHaveValue("");

  await page.waitForTimeout(700);

  console.table([
    {
      testId: "SC-DT-14",
      latestTestDate: await latestTestDate.inputValue(),
      retestBeforeClear,
      retestAfterClear: await retestDueDate.inputValue(),
      retestAutomaticallyCleared: (await retestDueDate.inputValue()) === "",
    },
  ]);

  // Manufacture Date should remain unchanged
  await expect(manufactureDate).toHaveValue(cylinderData.manufactureDate);

  await page.screenshot({
    path: test.info().outputPath("automatic-retest-date-investigation.png"),
    fullPage: true,
  });

  // Investigate Manufacture Date dependency
  console.log("\n========== MANUFACTURE DATE DEPENDENCY ==========");

  const manufactureScenarios = [
    {
      manufacture: "06/20/2018",
      predictedRetest: "06/20/2028",
    },
    {
      manufacture: "03/10/2022",
      predictedRetest: "03/10/2032",
    },
    {
      manufacture: "09/25/2024",
      predictedRetest: "09/25/2034",
    },
  ];

  const manufactureResults = [];

  for (const scenario of manufactureScenarios) {
    const previousRetest = await retestDueDate.inputValue();

    await manufactureDate.fill(scenario.manufacture);
    await manufactureDate.blur();

    await expect(manufactureDate).toHaveValue(scenario.manufacture);

    // Temporary diagnostic observation window
    await page.waitForTimeout(700);

    const actualRetest = await retestDueDate.inputValue();

    manufactureResults.push({
      manufactureDate: scenario.manufacture,
      previousRetest,
      predictedRetest: scenario.predictedRetest,
      actualRetest,
      autoUpdated: actualRetest !== previousRetest,
      matchesTenYearRule: actualRetest === scenario.predictedRetest,
    });
  }

  console.table(manufactureResults);

  // Cancel without saving
  await dialog
    .getByRole("button", {
      name: "Cancel",
      exact: true,
    })
    .click();

  await expect(dialog).not.toBeVisible();

  console.log("\nAutomatic Retest Date investigation: COMPLETED");
});
