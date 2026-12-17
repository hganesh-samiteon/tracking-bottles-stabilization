import { test, expect, type Response } from "@playwright/test";

import { openAssetList } from "../../helpers/asset-list-filter.helper";
import { protectAssetEditRequests } from "../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(120000);

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Returns
 * Objective: Verify Inspect Returns module using the explicit actions and assertions in this test.
 * Steps: Follow the Inspect Returns module flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - Inspect Returns module", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);

  const responses: unknown[] = [];
  const pending: Promise<void>[] = [];

  const listener = (response: Response) => {
    const url = new URL(response.url());

    if (
      response.request().method() !== "GET" ||
      !/\/api\/proxy\/(?:returns?|warehouses|customers|asset-types|products)(?:\/|$)/i.test(
        url.pathname,
      )
    ) {
      return;
    }

    pending.push(
      (async () => {
        responses.push({
          endpoint: url.pathname + url.search,
          status: response.status(),
          body: await response.json().catch(() => null),
        });
      })(),
    );
  };

  page.on("response", listener);

  const main = page.getByRole("main");

  try {
    await openAssetList(page);

    const returnsButton = page.getByRole("complementary").getByRole("button", {
      name: "Returns",
      exact: true,
    });

    await expect(returnsButton).toBeVisible();
    await returnsButton.click();

    await page.waitForTimeout(1500);

    console.log("\n========== RETURNS NAVIGATION ==========");
    console.log("URL:", page.url());
    console.log(await page.getByRole("complementary").ariaSnapshot());

    console.log("\n========== RETURNS SCREEN ==========");
    console.log(await main.ariaSnapshot());

    const controls = await main
      .locator("button, input, select, textarea, [role='tab']")
      .filter({ visible: true })
      .evaluateAll((elements) =>
        elements.map((element) => ({
          tag: element.tagName,
          text: element.textContent?.trim(),
          role: element.getAttribute("role"),
          placeholder: element.getAttribute("placeholder"),
          title: element.getAttribute("title"),
          ariaLabel: element.getAttribute("aria-label"),
          disabled:
            element.hasAttribute("disabled") ||
            element.getAttribute("aria-disabled") === "true",
          icons: Array.from(element.querySelectorAll("svg")).map((svg) =>
            svg.getAttribute("class"),
          ),
        })),
      );

    console.log("\n========== RETURNS CONTROLS ==========");
    console.log(JSON.stringify(controls, null, 2));

    console.log("\n========== RETURNS TABLES ==========");

    const tables = main.getByRole("table").filter({
      visible: true,
    });

    for (const table of await tables.all()) {
      console.log(await table.ariaSnapshot());
    }

    const filters = main.getByRole("button", {
      name: /^Filters?\b/i,
    });

    if ((await filters.count()) === 1 && (await filters.isEnabled())) {
      await filters.click();

      console.log("\n========== RETURNS FILTERS ==========");
      console.log(await page.locator("body").ariaSnapshot());

      await page.keyboard.press("Escape");
    }

    await test.info().attach("returns-screen", {
      body: await page.screenshot({ fullPage: true }),
      contentType: "image/png",
    });
  } finally {
    page.off("response", listener);
    await Promise.allSettled(pending);

    console.log("\n========== RETURNS API RESPONSES ==========");
    console.log(JSON.stringify(responses, null, 2));

    const unexpected = writes.filter(
      (write) =>
        !(
          write.origin === "https://events.mapbox.com" &&
          write.endpoint === "/events/v2" &&
          write.method === "POST"
        ),
    );

    console.log("BLOCKED MAPBOX TELEMETRY:", writes.length - unexpected.length);

    console.log("UNEXPECTED WRITES:", JSON.stringify(unexpected, null, 2));

    expect(unexpected).toHaveLength(0);
  }
});
