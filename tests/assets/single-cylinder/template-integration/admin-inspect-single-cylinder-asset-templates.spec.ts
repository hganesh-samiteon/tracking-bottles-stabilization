import { test, expect } from "@playwright/test";
import { openAddAssetForm} from "../../../../helpers/cylinder-form.helper";

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Single Cylinder
 * Objective: Verify inspect Single Cylinder Asset Templates using the explicit actions and assertions in this test.
 * Steps: Follow the inspect Single Cylinder Asset Templates flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - inspect Single Cylinder Asset Templates", async ({ page }) => {
  const apiCalls: {
    endpoint: string;
    status: number;
  }[] = [];

  const templateResponses: {
    endpoint: string;
    status: number;
    body: unknown;
  }[] = [];

  // 1. Block write requests
  await page.context().route("**/*", async (route) => {
    const method = route.request().method();

    if (["GET", "HEAD", "OPTIONS"].includes(method)) {
      await route.continue();
      return;
    }

    await route.abort("blockedbyclient");
  });

  // 2. Capture API responses
  page.on("response", async (response) => {
    const url = new URL(response.url());

    if (!url.pathname.startsWith("/api/proxy/")) {
      return;
    }

    if (response.request().method() !== "GET") {
      return;
    }

    const endpoint = url.pathname + url.search;

    apiCalls.push({
      endpoint,
      status: response.status(),
    });

    if (/template|batch-config/i.test(url.pathname)) {
      let body: unknown;

      try {
        body = await response.json();
      } catch {
        body = "(Response is not JSON)";
      }

      templateResponses.push({
        endpoint,
        status: response.status(),
        body,
      });
    }
  });

  // 3. Open Single Cylinder form
  const dialog = await openAddAssetForm(page);

  await dialog
    .getByRole("radio", {
      name: "Single Cylinder",
      exact: true,
    })
    .check();

  await expect(
    dialog.getByRole("heading", {
      name: "Create Cylinder",
      exact: true,
    }),
  ).toBeVisible();

  console.log("\n========== SC-AT-01 ==========");

  // 4. Wait for templates to finish loading
  await expect(dialog.getByText(/Loading templates/i)).not.toBeVisible({
    timeout: 15000,
  });

  // 5. Locate the template dropdown
  const templateDropdown = dialog.getByRole("combobox").filter({
    hasText: /Select Asset Template|No templates found/i,
  });

  await expect(templateDropdown).toHaveCount(1);
  await expect(templateDropdown).toBeVisible();

  const dropdownText = await templateDropdown.innerText();

  const dropdownEnabled = await templateDropdown.isEnabled();

  console.log("\n========== TEMPLATE DROPDOWN ==========");

  console.table([
    {
      text: dropdownText,
      enabled: dropdownEnabled,
    },
  ]);

  // 6. Inspect Create Asset Template button
  const createTemplateButton = dialog.getByRole("button", {
    name: "Create asset template",
    exact: true,
  });

  await expect(createTemplateButton).toBeVisible();

  console.log("\n========== CREATE TEMPLATE BUTTON ==========");

  console.table([
    {
      visible: await createTemplateButton.isVisible(),
      enabled: await createTemplateButton.isEnabled(),
      title: await createTemplateButton.getAttribute("title"),
      ariaLabel: await createTemplateButton.getAttribute("aria-label"),
    },
  ]);

  // 7. Inspect available template options
  let templateOptions: string[] = [];
  let dropdownOpened = false;

  if (dropdownEnabled) {
    await templateDropdown.click();
    dropdownOpened = true;

    // Temporary discovery window
    await page.waitForTimeout(1000);

    templateOptions = (await page.getByRole("option").allTextContents()).map(
      (text) => text.trim(),
    );

    console.log("\n========== AVAILABLE TEMPLATES ==========");

    console.table(
      templateOptions.map((name, index) => ({
        index: index + 1,
        template: name,
      })),
    );

    console.log("\n========== DROPDOWN ACCESSIBILITY ==========");

    console.log(await page.locator("body").ariaSnapshot());
  } else {
    console.log("Template dropdown is disabled.");
  }

  // 8. Capture evidence
  await page.screenshot({
    path: test.info().outputPath("SC-AT-01-template-discovery.png"),
    fullPage: true,
  });

  if (dropdownOpened) {
    await page.keyboard.press("Escape");
  }

  await expect(dialog).toBeVisible();

  // 9. Print API calls
  console.log("\n========== TEMPLATE API CALLS ==========");

  console.table(apiCalls);

  console.log("\n========== TEMPLATE API RESPONSES ==========");

  console.log(JSON.stringify(templateResponses, null, 2));

  // 10. Print final summary
  console.log("\n========== ASSET TEMPLATE SUMMARY ==========");

  console.table([
    {
      testId: "SC-AT-01",
      dropdownText,
      dropdownEnabled,
      optionCount: templateOptions.length,
      createTemplateButtonEnabled: await createTemplateButton.isEnabled(),
      templateApiResponses: templateResponses.length,
    },
  ]);

  // 11. Cancel without saving
  await dialog
    .getByRole("button", {
      name: "Cancel",
      exact: true,
    })
    .click();

  await expect(dialog).not.toBeVisible();

  console.log("\nSC-AT-01 investigation: COMPLETED");
});
