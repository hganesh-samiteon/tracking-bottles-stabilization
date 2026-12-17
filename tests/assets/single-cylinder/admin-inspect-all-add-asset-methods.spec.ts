import { test, expect } from "@playwright/test";

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Single Cylinder
 * Objective: Verify inspect all Add Asset methods using the explicit actions and assertions in this test.
 * Steps: Follow the inspect all Add Asset methods flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - inspect all Add Asset methods", async ({ page }) => {
  await page.goto("/dashboard");

  await expect(page).toHaveURL(/\/dashboard/);

  const assetsResponsePromise = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === "/api/proxy/assets" &&
      response.request().method() === "GET",
  );

  await page
    .getByRole("button", {
      name: "Assets",
      exact: true,
    })
    .click();

  expect((await assetsResponsePromise).status()).toBe(200);

  await expect(page.getByRole("table")).toBeVisible();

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

  await page
    .getByRole("button", {
      name: "Add Asset",
      exact: true,
    })
    .click();

  await expect(page.getByText("Add Method", { exact: false })).toBeVisible();

  const methods = [
    {
      name: "Bulk Upload",
      action: "Preview",
    },
    {
      name: "Single Cylinder",
      action: "Create Cylinder",
    },
    {
      name: "Pallet",
      action: "Create Pallet",
    },
  ];

  for (const method of methods) {
    console.log(`\n========== ${method.name.toUpperCase()} ==========`);

    // Select Add Method
    await page
      .getByText(method.name, {
        exact: true,
      })
      .click();

    const actionButton = page.getByRole("button", {
      name: method.action,
      exact: true,
    });

    await expect(actionButton).toBeVisible();

    // Use dialog when semantic role is available
    const dialog = page.getByRole("dialog");

    const scope =
      (await dialog.count()) === 1 && (await dialog.isVisible())
        ? dialog
        : page.locator("body");

    console.log("\n--- ACCESSIBILITY STRUCTURE ---");

    console.log(await scope.ariaSnapshot());

    // Inspect inputs and dropdowns
    const fields = await scope
      .locator('input, select, textarea, [role="combobox"]')
      .evaluateAll((elements) =>
        elements
          .filter(
            (element) =>
              element.getClientRects().length > 0 ||
              element.getAttribute("type") === "file",
          )
          .map((element) => {
            const field = element as HTMLInputElement;

            return {
              tag: field.tagName,
              type: field.getAttribute("type"),
              role: field.getAttribute("role"),
              name: field.getAttribute("name"),
              id: field.id,
              label: Array.from(field.labels ?? [])
                .map((label) => label.textContent?.trim())
                .join(", "),
              placeholder: field.getAttribute("placeholder"),
              value: field.value ?? field.textContent?.trim(),
              checked:
                field.type === "checkbox" || field.type === "radio"
                  ? field.checked
                  : undefined,
              required:
                field.required === true ||
                field.getAttribute("aria-required") === "true",
              disabled:
                field.disabled === true ||
                field.getAttribute("aria-disabled") === "true",
              readOnly: field.readOnly === true,
              accept: field.getAttribute("accept"),
            };
          }),
      );

    console.log("\n--- FORM FIELDS ---");

    console.table(fields);

    console.log("Primary action:", method.action);

    console.log("Primary action enabled:", await actionButton.isEnabled());

    console.log("\n--- API CALLS CAPTURED SO FAR ---");

    console.table(apiCalls);

    await page.screenshot({
      path: test
        .info()
        .outputPath(`${method.name.toLowerCase().replace(/\s+/g, "-")}.png`),
      fullPage: true,
    });

    console.log(`${method.name} inspection: COMPLETED`);
  }

  // Close without creating any assets
  await page
    .getByRole("button", {
      name: "Cancel",
      exact: true,
    })
    .click();

  await expect(
    page.getByRole("button", {
      name: "Create Pallet",
      exact: true,
    }),
  ).not.toBeVisible();

  console.log("\nAll Add Asset methods inspected successfully");
  console.log("Assets created: 0");
});
