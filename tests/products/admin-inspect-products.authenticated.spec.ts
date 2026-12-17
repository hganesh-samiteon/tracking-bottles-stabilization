import { test, expect, type Response } from "@playwright/test";

import { openAssetList } from "../../helpers/asset-list-filter.helper";
import { protectAssetEditRequests } from "../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(120000);

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Products
 * Objective: Verify Inspect Products module using the explicit actions and assertions in this test.
 * Steps: Follow the Inspect Products module flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - Inspect Products module", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);

  const responses: unknown[] = [];
  const pending: Promise<void>[] = [];

  const listener = (response: Response) => {
    const url = new URL(response.url());

    if (
      !url.pathname.startsWith("/api/") ||
      response.request().method() !== "GET"
    ) {
      return;
    }

    console.log("API:", response.status(), url.pathname + url.search);

    if (
      /product|catalog|category|inventory|warehouse|asset-type|uom/i.test(
        url.pathname,
      )
    ) {
      pending.push(
        (async () => {
          responses.push({
            endpoint: url.pathname + url.search,
            status: response.status(),
            body: await response.json().catch(() => null),
          });
        })(),
      );
    }
  };

  const main = page.getByRole("main");

  async function inspectControls() {
    return main
      .locator("button, input, select, textarea, a, [role='tab']")
      .filter({ visible: true })
      .evaluateAll((elements) =>
        elements.map((element) => ({
          tag: element.tagName,
          text: element.textContent?.trim(),
          role: element.getAttribute("role"),
          placeholder: element.getAttribute("placeholder"),
          title: element.getAttribute("title"),
          ariaLabel: element.getAttribute("aria-label"),
          href: element.getAttribute("href"),
          disabled:
            element.hasAttribute("disabled") ||
            element.getAttribute("aria-disabled") === "true",
          icons: Array.from(element.querySelectorAll("svg")).map((svg) =>
            svg.getAttribute("class"),
          ),
        })),
      );
  }

  async function inspectTables() {
    const tables = main.getByRole("table").filter({ visible: true });

    for (const table of await tables.all()) {
      console.log(await table.ariaSnapshot());
    }
  }

  page.on("response", listener);

  try {
    await openAssetList(page);

    const sidebar = page.getByRole("complementary");

    const products = sidebar.getByRole("button", {
      name: "Products",
      exact: true,
    });

    await expect(products).toBeVisible();

    await products.click();

    // Diagnostic observation period.
    await page.waitForTimeout(1500);

    console.log("\n========== PRODUCTS NAVIGATION ==========");
    console.log("URL:", page.url());
    console.log(await sidebar.ariaSnapshot());

    console.log("\n========== PRODUCTS SCREEN ==========");
    console.log(await main.ariaSnapshot());

    console.log("\n========== PRODUCTS CONTROLS ==========");
    console.log(JSON.stringify(await inspectControls(), null, 2));

    console.log("\n========== PRODUCTS TABLES ==========");
    await inspectTables();

    // Inspect filter dropdowns without modifying records.
    const combos = main.getByRole("combobox").filter({ visible: true });

    const comboCount = await combos.count();

    for (let index = 0; index < comboCount; index++) {
      const combo = combos.nth(index);

      if (!(await combo.isEnabled())) {
        continue;
      }

      if ((await combo.getAttribute("role")) !== "combobox") {
        continue;
      }

      console.log(`\n========== COMBOBOX ${index} ==========`);

      console.log("CURRENT:", await combo.innerText());

      await combo.click();

      const options = page.getByRole("option").filter({ visible: true });

      const appeared = await options
        .first()
        .waitFor({
          state: "visible",
          timeout: 3000,
        })
        .then(() => true)
        .catch(() => false);

      if (appeared) {
        console.log("OPTIONS:", await options.allTextContents());
      } else {
        console.log("No option list detected");
      }

      console.log(await page.locator("body").ariaSnapshot());

      await page.keyboard.press("Escape");
    }

    const filters = main.getByRole("button", {
      name: /^Filters?\b/i,
    });

    if ((await filters.count()) === 1 && (await filters.isEnabled())) {
      await filters.click();

      console.log("\n========== PRODUCTS FILTER PANEL ==========");

      console.log(await page.locator("body").ariaSnapshot());

      await page.keyboard.press("Escape");
    }

    await test.info().attach("products-list", {
      body: await page.screenshot({ fullPage: true }),
      contentType: "image/png",
    });

    // Inspect the first product only if its row is clickable.
    const table = main.getByRole("table").filter({ visible: true }).first();

    if (await table.count()) {
      const rows = table.locator("tbody tr");

      if (await rows.count()) {
        const row = rows.first();

        console.log("\n========== FIRST PRODUCT ROW ==========");

        console.log(await row.ariaSnapshot());

        console.log(
          "ROW HTML:",
          await row.evaluate((element) => element.outerHTML),
        );

        const clickable = await row.evaluate(
          (element) => getComputedStyle(element).cursor === "pointer",
        );

        console.log("CLICKABLE ROW:", clickable);

        if (clickable) {
          await row.getByRole("cell").first().click();

          await page.waitForTimeout(1500);

          console.log("\n========== PRODUCT DETAILS ==========");
          console.log("URL:", page.url());
          console.log(await page.locator("body").ariaSnapshot());

          console.log("\n========== DETAIL CONTROLS ==========");

          console.log(JSON.stringify(await inspectControls(), null, 2));

          console.log("\n========== DETAIL TABLES ==========");
          await inspectTables();

          await test.info().attach("product-details", {
            body: await page.screenshot({ fullPage: true }),
            contentType: "image/png",
          });
        }
      }
    }
  } finally {
    page.off("response", listener);

    await Promise.allSettled(pending);

    console.log("\n========== PRODUCTS API RESPONSES ==========");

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
