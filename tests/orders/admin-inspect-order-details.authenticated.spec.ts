import { test, expect, type Response } from "@playwright/test";

import { openAssetList } from "../../helpers/asset-list-filter.helper";
import { protectAssetEditRequests } from "../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(180000);

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Orders
 * Objective: Verify Inspect Order Details workflows using the explicit actions and assertions in this test.
 * Steps: Follow the Inspect Order Details workflows flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - Inspect Order Details workflows", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);

  const responses: unknown[] = [];
  const pending: Promise<void>[] = [];

  const captureResponse = (response: Response) => {
    const url = new URL(response.url());

    if (
      !url.pathname.startsWith("/api/proxy/") ||
      response.request().method() !== "GET"
    ) {
      return;
    }

    const task = (async () => {
      const body = await response.json().catch(() => null);

      responses.push({
        endpoint: url.pathname + url.search,
        status: response.status(),
        body,
      });
    })();

    pending.push(task);
  };

  page.on("response", captureResponse);

  const main = page.getByRole("main");

  try {
    await openAssetList(page);

    await page.getByRole("button", { name: "Orders", exact: true }).click();

    await page.getByRole("button", { name: "Order List", exact: true }).click();

    await expect(main.getByRole("table")).toBeVisible();

    const search = main.getByRole("searchbox");

    // Representative orders identified during Batch 1.
    const scenarios = [
      {
        label: "Open Customer Order",
        orderNumber: "S201752",
      },
      {
        label: "Delivered Inter Branch",
        orderNumber: "ML/INT/01889",
      },
      {
        label: "Delivered PO Refilling",
        orderNumber: "P735458",
      },
      {
        label: "Delivered Self Pickup",
        orderNumber: "S201751",
      },
      {
        label: "Out For Delivery",
        orderNumber: "HOU/INT/00611",
      },
    ];

    for (const scenario of scenarios) {
      console.log(`\n========== ${scenario.label} ==========`);

      await expect(search).toBeVisible();

      await search.fill(scenario.orderNumber);

      const row = main.getByRole("row").filter({
        has: page.getByRole("cell", {
          name: scenario.orderNumber,
          exact: true,
        }),
      });

      await expect(row).toHaveCount(1, {
        timeout: 20000,
      });

      console.log("ORDER ROW:", await row.ariaSnapshot());

      await row.getByRole("cell").first().click();

      await expect(search).toBeHidden({
        timeout: 15000,
      });

      // Allow detail requests to start, then wait for loading
      // indicators to disappear.
      await page.waitForTimeout(1000);

      await expect(main.getByText(/^Loading.*(?:…|\.\.\.)?$/i)).toHaveCount(0, {
        timeout: 20000,
      });

      console.log("DETAIL URL:", page.url());
      console.log("DETAIL SCREEN:", await main.ariaSnapshot());

      const controls = await main
        .locator("button, input, select, textarea, [role='tab']")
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

      console.log("DETAIL CONTROLS:", JSON.stringify(controls, null, 2));

      await test
        .info()
        .attach(`order-${scenario.orderNumber.replace(/\//g, "-")}`, {
          body: await page.screenshot({ fullPage: true }),
          contentType: "image/png",
        });

      const back = main.getByRole("button", {
        name: /^Back\b/i,
      });

      if ((await back.count()) === 1) {
        await back.click();
      } else {
        await page.goto("/dashboard?view=Order+List&section=Orders");
      }

      await expect(search).toBeVisible({
        timeout: 20000,
      });
    }
  } finally {
    page.off("response", captureResponse);

    await Promise.allSettled(pending);

    console.log("\n========== ORDER DETAIL APIs ==========");

    console.log(JSON.stringify(responses, null, 2));

    console.log("\n========== BLOCKED WRITES ==========");

    const isMapboxTelemetry = (write: (typeof writes)[number]) =>
      write.origin === "https://events.mapbox.com" &&
      write.endpoint === "/events/v2" &&
      write.method === "POST";

    const telemetryWrites = writes.filter(isMapboxTelemetry);

    const unexpectedWrites = writes.filter(
      (write) => !isMapboxTelemetry(write),
    );

    console.log("BLOCKED MAPBOX TELEMETRY:", telemetryWrites.length);

    console.log(
      "UNEXPECTED WRITES:",
      JSON.stringify(unexpectedWrites, null, 2),
    );

    expect(unexpectedWrites).toHaveLength(0);
  }
});
