import { test, expect } from "@playwright/test";

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Single Cylinder
 * Objective: Verify inspect Add Asset form using the explicit actions and assertions in this test.
 * Steps: Follow the inspect Add Asset form flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - inspect Add Asset form", async ({ page }) => {
  await page.goto("/dashboard");

  await expect(page).toHaveURL(/\/dashboard/);

  const assetsButton = page.getByRole("button", {
    name: "Assets",
    exact: true,
  });

  await expect(assetsButton).toBeVisible();

  const assetsResponsePromise = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === "/api/proxy/assets" &&
      response.request().method() === "GET",
  );

  await assetsButton.click();

  const assetsResponse = await assetsResponsePromise;

  expect(assetsResponse.status()).toBe(200);

  await expect(page.getByRole("table")).toBeVisible();

  const addAssetButton = page.getByRole("button", {
    name: "Add Asset",
    exact: true,
  });

  await expect(addAssetButton).toBeVisible();
  await expect(addAssetButton).toBeEnabled();

  // Capture API calls triggered by Add Asset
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

  // Open Add Asset form
  await addAssetButton.click();

  console.log("\n========== ADD ASSET FORM ==========");

  // Temporary wait for exploratory inspection only
  await page.waitForTimeout(2000);

  console.log("Current URL:", page.url());

  // Inspect dialog, if available
  const dialogs = page.getByRole("dialog");

  const dialogCount = await dialogs.count();

  console.log("Dialog count:", dialogCount);

  const formScope =
    dialogCount === 1 && (await dialogs.first().isVisible())
      ? dialogs.first()
      : page.locator("body");

  console.log("\n========== FORM CONTENT ==========");

  console.log(await formScope.innerText());

  // Inspect visible form fields
  const fields = await formScope
    .locator('input, select, textarea, [role="combobox"]')
    .evaluateAll((elements) =>
      elements
        .filter(
          (element) =>
            element.getClientRects().length > 0 &&
            getComputedStyle(element).visibility !== "hidden",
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
            ariaLabel: field.getAttribute("aria-label"),
            value:
              field.type === "password"
                ? "[REDACTED]"
                : (field.value ?? field.textContent?.trim()),
            required:
              field.required === true ||
              field.getAttribute("aria-required") === "true",
            disabled:
              field.disabled === true ||
              field.getAttribute("aria-disabled") === "true",
            readOnly: field.readOnly === true,
          };
        }),
    );

  console.log("\n========== FORM FIELDS ==========");

  console.table(fields);

  // Inspect labels
  const labels = await formScope.locator("label").allTextContents();

  console.log("\n========== FORM LABELS ==========");

  console.log(labels);

  // Inspect buttons
  const buttons = await formScope.getByRole("button").evaluateAll((elements) =>
    elements
      .filter((element) => element.getClientRects().length > 0)
      .map((element) => ({
        text: element.textContent?.trim(),
        ariaLabel: element.getAttribute("aria-label"),
        title: element.getAttribute("title"),
        disabled:
          element.hasAttribute("disabled") ||
          element.getAttribute("aria-disabled") === "true",
        type: element.getAttribute("type"),
      })),
  );

  console.log("\n========== FORM BUTTONS ==========");

  console.table(buttons);

  console.log("\n========== ADD ASSET API CALLS ==========");

  console.table(apiCalls);

  // Inspect accessibility structure
  console.log("\n========== ACCESSIBILITY STRUCTURE ==========");

  console.log(await formScope.ariaSnapshot());

  // Capture screenshot
  await page.screenshot({
    path: test.info().outputPath("add-asset-form.png"),
    fullPage: true,
  });

  expect(fields.length).toBeGreaterThan(0);

  console.log("\nAdd Asset form inspection: COMPLETED");
});
