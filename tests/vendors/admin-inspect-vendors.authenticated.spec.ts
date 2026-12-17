import { test, expect, type Response } from "@playwright/test";
import { openAssetList } from "../../helpers/asset-list-filter.helper";
import { protectAssetEditRequests } from "../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(120000);

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Vendors
 * Objective: Verify Inspect Vendors module using the explicit actions and assertions in this test.
 * Steps: Follow the Inspect Vendors module flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - Inspect Vendors module", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const pending: Promise<void>[] = [];
  const main = page.getByRole("main");
  const sidebar = page.getByRole("complementary");
  const listener = (r: Response) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith("/api/") || r.request().method() !== "GET")
      return;
    console.log("API:", r.status(), u.pathname + u.search);
    if (/customer|vendor|partner|address|rental-rate/i.test(u.pathname)) {
      pending.push(
        (async () => {
          console.log(
            "VENDOR API:",
            JSON.stringify({
              endpoint: u.pathname + u.search,
              status: r.status(),
              body: await r.json().catch(() => null),
            }),
          );
        })(),
      );
    }
  };
  page.on("response", listener);
  async function snapshot(label: string) {
    console.log(`\n========== ${label} ==========`);
    console.log("URL:", page.url());
    console.log(await page.locator("body").ariaSnapshot());
    console.log(
      "CONTROLS:",
      JSON.stringify(
        await main
          .locator("button,input,select,textarea,a,[role=tab]")
          .filter({ visible: true })
          .evaluateAll((es) =>
            es.map((e) => ({
              tag: e.tagName,
              text: e.textContent?.trim(),
              role: e.getAttribute("role"),
              placeholder: e.getAttribute("placeholder"),
              title: e.getAttribute("title"),
              ariaLabel: e.getAttribute("aria-label"),
              href: e.getAttribute("href"),
              disabled:
                e.hasAttribute("disabled") ||
                e.getAttribute("aria-disabled") === "true",
              icons: Array.from(e.querySelectorAll("svg")).map((s) =>
                s.getAttribute("class"),
              ),
            })),
          ),
        null,
        2,
      ),
    );
    await test.info().attach(label.toLowerCase().replace(/\s+/g, "-"), {
      body: await page.screenshot({ fullPage: true }),
      contentType: "image/png",
    });
  }
  try {
    await openAssetList(page);
    await sidebar.getByRole("button", { name: "Vendors", exact: true }).click();
    await expect(
      page.getByRole("banner").getByRole("heading", { name: /Vendor/i }),
    ).toBeVisible({ timeout: 20000 });
    const table = main.getByRole("table").filter({ visible: true }).first();
    await expect(table).toBeVisible({ timeout: 20000 });
    await expect(table.locator("tbody tr td").first()).toBeVisible({
      timeout: 20000,
    });
    // Observation period only; this is diagnostic, not a functional assertion.
    await page.waitForTimeout(1500);
    await snapshot("VENDOR LIST");
    const combos = main.getByRole("combobox").filter({ visible: true });
    for (let i = 0; i < (await combos.count()); i++) {
      const c = combos.nth(i);
      if (
        !(await c.isEnabled()) ||
        (await c.getAttribute("role")) !== "combobox"
      )
        continue;
      await c.click();
      const options = page.getByRole("option").filter({ visible: true });
      if (
        await options
          .first()
          .waitFor({ state: "visible", timeout: 3000 })
          .then(() => true)
          .catch(() => false)
      )
        console.log("COMBO OPTIONS:", i, await options.allTextContents());
      console.log(await page.locator("body").ariaSnapshot());
      await page.keyboard.press("Escape");
    }
    const filters = main.getByRole("button", { name: /^Filters?\b/i });
    if ((await filters.count()) === 1 && (await filters.isEnabled())) {
      await filters.click();
      await page.waitForTimeout(500);
      await snapshot("VENDOR FILTERS");
      await page.keyboard.press("Escape");
      const cancel = page
        .getByRole("dialog")
        .getByRole("button", { name: "Cancel", exact: true })
        .filter({ visible: true });
      if ((await cancel.count()) === 1) await cancel.click();
    }
    const row = table.locator("tbody tr").first();
    console.log("FIRST ROW HTML:", await row.evaluate((e) => e.outerHTML));
    const cell = row.getByRole("cell").first();
    const clickable =
      (await row.evaluate((e) => getComputedStyle(e).cursor === "pointer")) ||
      (await cell.evaluate((e) => getComputedStyle(e).cursor === "pointer"));
    console.log("CLICKABLE ROW:", clickable);
    if (clickable && !(await row.innerText()).includes("No Data Available")) {
      await cell.click();
      await page.waitForTimeout(1500);
      await snapshot("VENDOR DETAILS");
      const tabs = main.getByRole("tab").filter({ visible: true });
      console.log("DETAIL TABS:", await tabs.allTextContents());
      // Inspect only known informational tabs, never action buttons.
      for (const label of [
        "Addresses",
        "Assets",
        "Orders",
        "Returns",
        "Rental Rates",
        "Contacts",
      ]) {
        const tab = main.getByRole("tab", { name: label, exact: true });
        if ((await tab.count()) === 1 && (await tab.isEnabled())) {
          await tab.click();
          await page.waitForTimeout(1000);
          await snapshot(`VENDOR TAB ${label}`);
        }
      }
    }
  } finally {
    page.off("response", listener);
    await Promise.allSettled(pending);
    const unexpected = writes.filter(
      (w) =>
        !(
          w.origin === "https://events.mapbox.com" &&
          w.endpoint === "/events/v2" &&
          w.method === "POST"
        ),
    );
    console.log("BLOCKED MAPBOX TELEMETRY:", writes.length - unexpected.length);
    console.log("UNEXPECTED WRITES:", JSON.stringify(unexpected, null, 2));
    expect(unexpected).toHaveLength(0);
  }
});
