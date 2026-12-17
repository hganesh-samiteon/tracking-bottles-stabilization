import { test, expect } from "@playwright/test";
import { fillSingleCylinderForm} from "../../../helpers/cylinder-form.helper";

const mandatoryDropdownCases = [
  {
    id: "SC-MF-07",
    field: "Cylinder Type",
    skipDropdown: "cylinderType",
    placeholder: "Select cylinder type",
    payloadKey: "assetTypeId",
  },
  {
    id: "SC-MF-08",
    field: "Product Code",
    skipDropdown: "productCode",
    placeholder: "Select product code",
    payloadKey: "productCode",
  },
  {
    id: "SC-MF-09",
    field: "Manufacturer",
    skipDropdown: "manufacturer",
    placeholder: "Select manufacturer",
    payloadKey: "manufacturerId",
  },
  {
    id: "SC-MF-10",
    field: "Capacity",
    skipDropdown: "capacity",
    placeholder: "Select capacity",
    payloadKey: "capacityId",
  },
  {
    id: "SC-MF-11",
    field: "Valve Size",
    skipDropdown: "valveSize",
    placeholder: "Select valve size",
    payloadKey: "valveId",
  },
] as const;

for (const scenario of mandatoryDropdownCases) {
/**
 * Test ID: Each scenario's original ID appears in its generated title and source data
 * Role: Admin
 * Module: Single Cylinder
 * Objective: Exercise each generated case using its scenario data while preserving the original ID, role, inputs, and assertions.
 * Steps: Apply each scenario data record's role, identifier, description, and inputs to the shared test flow.
 * Expected Result: Each generated case satisfies the assertions for its declared scenario data; an intercepted request does not imply persistence.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
  test(`Admin - validate mandatory Cylinder dropdown - ${scenario.field}`, async ({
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

    // 2. Populate the form except the target dropdown
    const { dialog } = await fillSingleCylinderForm(page, {
      skipDropdown: scenario.skipDropdown,
    });

    console.log(`\n========== ${scenario.id} ==========`);

    console.log("Mandatory field:", scenario.field);

    // 3. Verify target dropdown remains unselected
    const dropdown = dialog.getByRole("combobox").filter({
      hasText: new RegExp(`^${scenario.placeholder}\\s*▼?\\s*$`, "i"),
    });

    await expect(dropdown).toHaveCount(1);
    await expect(dropdown).toBeVisible();

    console.log(`${scenario.field} unselected: PASSED`);

    // 4. Verify Cylinder Type dependency
    if (scenario.skipDropdown === "cylinderType") {
      const productDropdown = dialog.getByRole("combobox").filter({
        hasText: /^Select cylinder type first\s*▼?\s*$/i,
      });

      await expect(productDropdown).toBeVisible();
      await expect(productDropdown).toBeDisabled();

      console.log("Dependent Product Code disabled: PASSED");
    }

    // 5. Capture initial validation messages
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

    // 6. Attempt submission
    if (buttonEnabled) {
      await createButton.click();

      // Temporary observation window
      await page.waitForTimeout(2000);
    } else {
      console.log("Submission prevented by disabled button");
    }

    // 7. Collect validation feedback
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

    // 8. Inspect creation requests
    const submissionRequests = creationRequests.slice(requestCountBefore);

    console.log("\n========== CAPTURED PAYLOADS ==========");

    console.log(JSON.stringify(submissionRequests, null, 2));

    // 9. Print test summary
    console.log("\n========== MANDATORY DROPDOWN SUMMARY ==========");

    console.table([
      {
        testId: scenario.id,
        field: scenario.field,
        dropdownUnselected: true,
        createButtonEnabled: buttonEnabled,
        creationRequests: submissionRequests.length,
        submittedValue:
          submissionRequests.length > 0
            ? (submissionRequests[0][scenario.payloadKey] ??
              "(missing or null)")
            : "(no request)",
        validationMessages: newMessages.join(" | "),
        notifications: notifications.join(" | "),
        submissionPrevented: submissionRequests.length === 0,
      },
    ]);

    // 10. Capture evidence
    await page.screenshot({
      path: test.info().outputPath(`${scenario.id}-mandatory-dropdown.png`),
      fullPage: true,
    });

    // 11. Validate submission prevention
    await expect(dialog).toBeVisible();

    expect
      .soft(
        submissionRequests.length,
        `Creation should be prevented without ${scenario.field}`,
      )
      .toBe(0);

    // 12. Cancel without saving
    await dialog
      .getByRole("button", {
        name: "Cancel",
        exact: true,
      })
      .click();

    await expect(dialog).not.toBeVisible();

    console.log(`${scenario.id} investigation: COMPLETED`);
  });
}
