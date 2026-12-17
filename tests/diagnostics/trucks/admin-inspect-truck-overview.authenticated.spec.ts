import { test, expect, type Response } from "@playwright/test";

import { openAssetList } from "../../../helpers/asset-list-filter.helper";
import { protectAssetEditRequests } from "../../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(120000);

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Trucks Diagnostics
 * Objective: Verify Inspect Truck Overview using the explicit actions and assertions in this test.
 * Steps: Follow the Inspect Truck Overview flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test(
  "Admin - Inspect Truck Overview",
  { tag: ["@diagnostic", "@admin", "@ui", "@api"] },
  async ({ page }) => {
  const writes = await protectAssetEditRequests(page);

  const pending: Promise<void>[] = [];
  const responses: unknown[] = [];

  const main = page.getByRole("main");
  const sidebar = page.getByRole("complementary");

  const listener = (response: Response) => {
    const url = new URL(response.url());

    if (
      !url.pathname.startsWith("/api/") ||
      response.request().method() !== "GET"
    ) {
      return;
    }

    console.log("API:", response.status(), url.pathname + url.search);

    if (/truck|driver|warehouse|manifest|order|load/i.test(url.pathname)) {
      pending.push(
        (async () => {
          responses.push({
            endpoint: url.pathname + url.search,
            status: response.status(),
            body: await response.json().catch(() => null),
            },
          );
        })(),
      );
    }
  };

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

  async function inspectScreen(label: string) {
    console.log(`\n========== ${label} ==========`);
    console.log("URL:", page.url());
    console.log(await main.ariaSnapshot());

    console.log("CONTROLS:", JSON.stringify(await inspectControls(), null, 2));

    const tables = main.getByRole("table").filter({ visible: true });

    for (const table of await tables.all()) {
      console.log("TABLE:", await table.ariaSnapshot());
    }

    await test.info().attach(label, {
      body: await page.screenshot({ fullPage: true }),
      contentType: "image/png",
    });
  }

  page.on("response", listener);

  try {
    await openAssetList(page);

    await sidebar
      .getByRole("button", {
        name: "Trucks",
        exact: true,
      })
      .click();

    const overview = sidebar.getByRole("button", {
      name: "Truck Overview",
      exact: true,
    });

    await overview
      .waitFor({
        state: "visible",
        timeout: 5000,
      })
      .catch(() => undefined);

    if ((await overview.count()) === 1 && (await overview.isVisible())) {
      const currentView = new URL(page.url()).searchParams.get("view");

      if (currentView !== "Truck Overview") {
        await overview.click();
      }
    }

    // Diagnostic observation period.
    await page.waitForTimeout(2000);

    console.log("\n========== TRUCK NAVIGATION ==========");
    console.log(await sidebar.ariaSnapshot());

    await inspectScreen("TRUCK OVERVIEW");

    // Inspect available dropdown options.
    const combos = main.getByRole("combobox").filter({ visible: true });

    const comboCount = await combos.count();

    for (let index = 0; index < comboCount; index++) {
      const combo = combos.nth(index);

      if (!(await combo.isEnabled())) continue;

      if ((await combo.getAttribute("role")) !== "combobox") {
        continue;
      }

      console.log(`\n========== COMBOBOX ${index} ==========`);

      console.log("CURRENT:", await combo.innerText());

      await combo.click();

      const options = page.getByRole("option").filter({ visible: true });

      await options
        .first()
        .waitFor({
          state: "visible",
          timeout: 3000,
        })
        .catch(() => undefined);

      console.log("OPTIONS:", await options.allTextContents());

      console.log(await page.locator("body").ariaSnapshot());

      await page.keyboard.press("Escape");
    }

    // Inspect the filter panel, if available.
    const filterButton = main
      .getByRole("button", {
        name: /^Filters?\b/i,
      })
      .filter({ visible: true });

    if (
      (await filterButton.count()) === 1 &&
      (await filterButton.isEnabled())
    ) {
      await filterButton.click();

      console.log("\n========== TRUCK FILTER PANEL ==========");
      console.log(await page.locator("body").ariaSnapshot());

      await page.keyboard.press("Escape");
    }

    // Inspect creation form without submitting.
    const createButton = main
      .getByRole("button", {
        name: /^(add|create|new)\s+truck$/i,
      })
      .filter({ visible: true });

    if (
      (await createButton.count()) === 1 &&
      (await createButton.isEnabled())
    ) {
      await createButton.click();

      console.log("\n========== CREATE TRUCK FORM ==========");
      console.log(await page.locator("body").ariaSnapshot());

      await test.info().attach("create-truck-form", {
        body: await page.screenshot({ fullPage: true }),
        contentType: "image/png",
      });

      const cancel = page
        .getByRole("button", {
          name: "Cancel",
          exact: true,
        })
        .filter({ visible: true });

      if ((await cancel.count()) === 1) {
        await cancel.click();
      } else {
        await page.keyboard.press("Escape");
      }
    }

    // Inspect an existing truck.
    const table = main.getByRole("table").filter({ visible: true }).first();

    if (await table.count()) {
      const rows = table.locator("tbody tr");

      if (await rows.count()) {
        const row = rows.first();

        console.log("\n========== FIRST TRUCK ROW ==========");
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

          await page.waitForTimeout(2000);

          await inspectScreen("TRUCK DETAILS");

          const tabs = main.getByRole("tab").filter({ visible: true });

          console.log("DETAIL TABS:", await tabs.allTextContents());
        }
      }
    }

    // Also supports inspection of card-based layouts.
    console.log("\n========== TRUCK CARD CANDIDATES ==========");

    console.log(
      await main
        .locator("article, [data-slot='card'], [class*='cursor-pointer']")
        .filter({ visible: true })
        .evaluateAll((elements) =>
          elements.slice(0, 15).map((element) => ({
            tag: element.tagName,
            text: element.textContent?.trim(),
            className: element.getAttribute("class"),
          })),
        ),
    );
  } finally {
    page.off("response", listener);

    await Promise.allSettled(pending);

    console.log("\n========== TRUCK API RESPONSES ==========");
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
