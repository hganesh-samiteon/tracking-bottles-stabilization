import { test, expect, type Response } from "@playwright/test";
import { openAssetList } from "../../helpers/asset-list-filter.helper";
import { protectAssetEditRequests } from "../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(120000);

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Returns
 * Objective: Verify Inspect Return Details using the explicit actions and assertions in this test.
 * Steps: Follow the Inspect Return Details flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - Inspect Return Details", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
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

    if (/return|pickup|orders|truck-loads/i.test(url.pathname)) {
      pending.push(
        (async () => {
          console.log(
            "API RESPONSE:",
            JSON.stringify({
              endpoint: url.pathname + url.search,
              status: response.status(),
              body: await response.json().catch(() => null),
            }),
          );
        })(),
      );
    }
  };

  page.on("response", listener);

  const main = page.getByRole("main");

  try {
    await openAssetList(page);

    const responsePromise = page.waitForResponse(
      (response) =>
        response.request().method() === "GET" &&
        new URL(response.url()).pathname === "/api/proxy/truck-loads/returns",
      { timeout: 20000 },
    );

    await page
      .getByRole("complementary")
      .getByRole("button", {
        name: "Returns",
        exact: true,
      })
      .click();

    const response = await responsePromise;
    expect(response.status()).toBe(200);

    const body = await response.json();

    expect(body.success).toBe(true);
    expect(body.data.items.length).toBeGreaterThan(0);

    const selectedReturn = body.data.items[0];

    console.log("\n========== SELECTED RETURN ==========");
    console.log(JSON.stringify(selectedReturn, null, 2));

    const row = main
      .getByRole("table")
      .locator("tbody tr")
      .filter({
        has: page.getByRole("cell", {
          name: selectedReturn.customer.name,
          exact: true,
        }),
      })
      .first();

    await expect(row).toBeVisible();

    console.log("\n========== RETURN ROW ==========");
    console.log(await row.ariaSnapshot());

    console.log(
      "ROW HTML:",
      await row.evaluate((element) => element.outerHTML),
    );

    const previousUrl = page.url();

    await row
      .getByRole("cell", {
        name: selectedReturn.customer.name,
        exact: true,
      })
      .click();

    // Diagnostic observation period for navigation/rendering.
    await page.waitForTimeout(1500);

    console.log("\n========== RETURN DETAILS ==========");
    console.log("Previous URL:", previousUrl);
    console.log("Current URL:", page.url());
    console.log(await page.locator("body").ariaSnapshot());

    console.log("\n========== VISIBLE CONTROLS ==========");

    const controls = await page
      .locator("button, input, textarea, select, [role='combobox'], a")
      .filter({ visible: true })
      .evaluateAll((elements) =>
        elements.map((element) => ({
          tag: element.tagName,
          text: element.textContent?.trim(),
          role: element.getAttribute("role"),
          href: element.getAttribute("href"),
          placeholder: element.getAttribute("placeholder"),
          title: element.getAttribute("title"),
          ariaLabel: element.getAttribute("aria-label"),
          disabled: element.hasAttribute("disabled"),
        })),
      );

    console.log(JSON.stringify(controls, null, 2));

    console.log("\n========== RETURN TABLES ==========");

    const tables = page.getByRole("table").filter({ visible: true });

    for (const table of await tables.all()) {
      console.log(await table.ariaSnapshot());
    }

    console.log("\n========== RETURN IMAGES ==========");

    const images = await main
      .locator("img")
      .filter({ visible: true })
      .evaluateAll((elements) =>
        elements.map((element) => ({
          alt: element.getAttribute("alt"),
          src: element.getAttribute("src"),
          loaded: (element as HTMLImageElement).complete,
          naturalWidth: (element as HTMLImageElement).naturalWidth,
        })),
      );

    console.log(JSON.stringify(images, null, 2));

    await test.info().attach("return-details", {
      body: await page.screenshot({ fullPage: true }),
      contentType: "image/png",
    });
  } finally {
    page.off("response", listener);
    await Promise.allSettled(pending);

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
