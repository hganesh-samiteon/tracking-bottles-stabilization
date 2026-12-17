import { test, expect } from "@playwright/test";
import { protectAssetEditRequests } from "../../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Dashboard Diagnostics
 * Objective: Verify Inspect Dashboard using the explicit actions and assertions in this test.
 * Steps: Follow the Inspect Dashboard flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test(
  "Admin - Inspect Dashboard",
  { tag: ["@diagnostic", "@admin", "@ui", "@api"] },
  async ({ page }) => {
  const blocked = await protectAssetEditRequests(page);

  try {
    const pending = page.waitForResponse(
      (r) =>
        new URL(r.url()).pathname === "/api/proxy/reports/dashboard/summary" &&
        r.request().method() === "GET" &&
        r.status() === 200,
      { timeout: 30000 },
    );

    await page.goto("/dashboard");

    const response = await pending;

    console.log("DASHBOARD API:", response.url());
    console.log(JSON.stringify(await response.json(), null, 2));

    const main = page.getByRole("main");

    await expect(main).toBeVisible();

    await page.waitForTimeout(1500);

    console.log("DASHBOARD SCREEN:", await page.locator("body").ariaSnapshot());

    console.log(
      "DASHBOARD CONTROLS:",
      JSON.stringify(
        await main
          .locator("button, select, [role='combobox']")
          .evaluateAll((elements) =>
            elements.map((el) => ({
              text: el.textContent?.trim(),
              role: el.getAttribute("role"),
              ariaLabel: el.getAttribute("aria-label"),
              title: el.getAttribute("title"),
              disabled: el.hasAttribute("disabled"),
            })),
          ),
        null,
        2,
      ),
    );
  } finally {
    console.log("BLOCKED WRITES:", blocked);
  }
  },
);
