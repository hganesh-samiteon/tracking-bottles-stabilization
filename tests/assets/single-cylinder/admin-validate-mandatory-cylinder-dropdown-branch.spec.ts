import { test, expect } from "@playwright/test";
import { fillSingleCylinderForm, type CylinderAssetTemplate } from "../../../helpers/cylinder-form.helper";

test("Admin - validate mandatory Cylinder dropdown - Branch", async ({
  page,
}) => {
  const creationRequests: Record<string, unknown>[] = [];

  // 1. Intercept and block write requests
  await page.context().route("**/*", async (route) => {
    const request = route.request();
    const method = request.method();
    const url = new URL(request.url());

    if (url.pathname === "/api/proxy/assets" && method === "POST") {
      try {
        creationRequests.push(request.postDataJSON());
      } finally {
        await route.abort("blockedbyclient");
      }

      return;
    }

    if (["GET", "HEAD", "OPTIONS"].includes(method)) {
      await route.continue();
      return;
    }

    await route.abort("blockedbyclient");
  });

  // 2. Populate all fields except Branch
  const { dialog } = await fillSingleCylinderForm(page, {
    skipDropdown: "branch",
  });

  console.log("\n========== SC-MF-06 ==========");

  // 3. Verify Branch remains unselected
  const branchDropdown = dialog.getByRole("combobox").filter({
    hasText: /^Select branch\s*▼?\s*$/i,
  });

  await expect(branchDropdown).toHaveCount(1);
  await expect(branchDropdown).toBeVisible();

  console.log("Branch unselected: PASSED");

  // 4. Capture form state before submission
  const beforeMessages = (await dialog.innerText())
    .split("\n")
    .map((text) => text.trim())
    .filter(Boolean);

  const createButton = dialog.getByRole("button", {
    name: "Create Cylinder",
    exact: true,
  });

  const buttonEnabled = await createButton.isEnabled();
  const requestCountBefore = creationRequests.length;

  // 5. Attempt submission
  if (buttonEnabled) {
    await createButton.click();

    // Temporary observation window
    await page.waitForTimeout(2000);
  } else {
    console.log("Submission prevented by disabled button");
  }

  // 6. Collect validation messages
  const afterMessages = (await dialog.innerText())
    .split("\n")
    .map((text) => text.trim())
    .filter(Boolean);

  const newMessages = afterMessages.filter(
    (message) => !beforeMessages.includes(message),
  );

  const notifications = await page
    .locator('[role="alert"], ' + '[role="status"], ' + "[data-sonner-toast]")
    .allTextContents();

  // 7. Inspect creation requests
  const submissionRequests = creationRequests.slice(requestCountBefore);

  console.log("\n========== CAPTURED PAYLOADS ==========");
  console.log(JSON.stringify(submissionRequests, null, 2));

  // 8. Print summary
  console.log("\n========== MANDATORY DROPDOWN SUMMARY ==========");

  console.table([
    {
      testId: "SC-MF-06",
      field: "Branch",
      branchUnselected: true,
      createButtonEnabled: buttonEnabled,
      creationRequests: submissionRequests.length,
      submittedBranchId:
        submissionRequests.length > 0
          ? (submissionRequests[0].branchId ?? "(missing or null)")
          : "(no request)",
      validationMessages: newMessages.join(" | "),
      notifications: notifications.join(" | "),
    },
  ]);

  // 9. Capture evidence
  await page.screenshot({
    path: test.info().outputPath("SC-MF-06-mandatory-branch.png"),
    fullPage: true,
  });

  // 10. Validate submission prevention
  await expect(dialog).toBeVisible();

  expect
    .soft(
      submissionRequests.length,
      "Creation should be prevented without Branch",
    )
    .toBe(0);

  // 11. Cancel without saving
  await dialog
    .getByRole("button", {
      name: "Cancel",
      exact: true,
    })
    .click();

  await expect(dialog).not.toBeVisible();

  console.log("SC-MF-06 investigation: COMPLETED");
});
