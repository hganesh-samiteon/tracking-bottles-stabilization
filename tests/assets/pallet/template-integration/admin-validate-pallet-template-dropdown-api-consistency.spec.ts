import { test, expect } from "@playwright/test";

import { openPalletForm } from "../../../../helpers/pallet-form.helper";

test.use({
  serviceWorkers: "block",
});

type PalletTemplate = {
  id: number;
  name: string;
  isPallet: boolean;
  active: boolean;
};

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Pallet
 * Objective: Verify validate Pallet Template dropdown and API consistency using the explicit actions and assertions in this test.
 * Steps: Follow the validate Pallet Template dropdown and API consistency flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - validate Pallet Template dropdown and API consistency", async ({
  page,
}) => {
  const blockedWrites: string[] = [];

  // 1. Prevent all write requests
  await page.context().route("**/*", async (route) => {
    const request = route.request();

    if (["GET", "HEAD", "OPTIONS"].includes(request.method())) {
      await route.continue();
      return;
    }

    blockedWrites.push(
      `${request.method()} ${new URL(request.url()).pathname}`,
    );

    await route.abort("blockedbyclient");
  });

  // 2. Register template API listener
  const templateResponsePromise = page.waitForResponse((response) => {
    const url = new URL(response.url());

    return (
      response.request().method() === "GET" &&
      url.pathname === "/api/proxy/asset-batch-configs" &&
      url.searchParams.get("isPallet") === "true" &&
      url.searchParams.get("active") === "true"
    );
  });

  // 3. Open Pallet form
  const dialog = await openPalletForm(page);

  console.log("\n========== PL-AT-01 ==========");

  // 4. Validate template API response
  const response = await templateResponsePromise;

  expect(response.status()).toBe(200);

  const body = await response.json();

  expect(body.success).toBe(true);

  const templates: PalletTemplate[] = body.data.items;

  expect(Array.isArray(templates)).toBe(true);

  console.log("\n========== PALLET TEMPLATE API ==========");

  console.log("Endpoint:", response.url());
  console.log("Status:", response.status());

  console.log(JSON.stringify(body, null, 2));

  // 5. Verify template classification
  for (const template of templates) {
    expect(
      template.isPallet,
      `${template.name} must be a Pallet template`,
    ).toBe(true);

    expect(template.active, `${template.name} must be active`).toBe(true);
  }

  // 6. Locate template dropdown
  const dropdowns = dialog.getByRole("combobox");

  await expect(dropdowns).toHaveCount(4);

  const templateDropdown = dropdowns.nth(0);

  await expect(templateDropdown).toBeVisible();

  await expect(templateDropdown).not.toContainText(/loading/i, {
    timeout: 15000,
  });

  const expectedNames = templates.map((template) => template.name);

  let actualNames: string[] = [];

  // 7. Validate UI according to available API data
  if (templates.length === 0) {
    console.log("\nNo active Pallet templates available");

    await expect(templateDropdown).toBeDisabled();

    await expect(templateDropdown).toHaveText(
      /^\s*No templates found\s*▼?\s*$/i,
    );

    console.log("Empty template dropdown behavior: PASSED");
  } else {
    await expect(templateDropdown).toBeEnabled();

    await templateDropdown.click();

    const listbox = page.getByRole("listbox");

    await expect(listbox).toBeVisible();

    const options = listbox.getByRole("option");

    await expect(options.first()).toBeVisible();

    actualNames = await options.evaluateAll((elements) =>
      elements
        .filter(
          (element) =>
            !element.hasAttribute("disabled") &&
            !element.hasAttribute("data-disabled") &&
            element.getAttribute("aria-disabled") !== "true",
        )
        .map((element) => element.textContent?.trim() || "")
        .filter((text) => text !== "" && !/^(select|no |loading)/i.test(text)),
    );

    console.log("\n========== TEMPLATE OPTIONS ==========");

    console.log("Expected:", expectedNames);
    console.log("Actual:", actualNames);

    expect([...actualNames].sort()).toEqual([...expectedNames].sort());

    await page.keyboard.press("Escape");

    await expect(listbox).not.toBeVisible();
  }

  // 8. Verify Create Template button
  const createTemplateButton = dialog.getByRole("button", {
    name: "Create asset template",
    exact: true,
  });

  await expect(createTemplateButton).toBeVisible();

  await expect(createTemplateButton).toBeEnabled();

  // 9. Ensure other mandatory dropdowns remain available
  await expect(dropdowns.nth(1)).toBeEnabled();

  await expect(dropdowns.nth(2)).toBeEnabled();

  await expect(dropdowns.nth(3)).toBeEnabled();

  // 10. Print execution summary
  console.log("\n========== PL-AT-01 FINAL SUMMARY ==========");

  console.table([
    {
      apiStatus: response.status(),
      apiTemplateCount: templates.length,
      uiTemplateCount: actualNames.length,
      templateDropdownEnabled: await templateDropdown.isEnabled(),
      createTemplateButtonEnabled: await createTemplateButton.isEnabled(),
      countsMatch: templates.length === actualNames.length,
    },
  ]);

  // 11. Capture evidence
  await page.screenshot({
    path: test.info().outputPath("PL-AT-01-template-dropdown-consistency.png"),
    fullPage: true,
  });

  // 12. Cancel without saving
  await dialog
    .getByRole("button", {
      name: "Cancel",
      exact: true,
    })
    .click();

  await expect(dialog).not.toBeVisible();

  // 13. Verify no write requests
  expect(blockedWrites).toHaveLength(0);

  console.log("Blocked writes:", blockedWrites);

  console.log("\nPL-AT-01 execution: COMPLETED");
});
