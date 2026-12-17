import { test, expect, type Response } from "@playwright/test";
import { openAssetList } from "../../helpers/asset-list-filter.helper";
import { protectAssetEditRequests } from "../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(120000);
/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Warehouses
 * Objective: Verify Inspect Warehouses module using the explicit actions and assertions in this test.
 * Steps: Follow the Inspect Warehouses module flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - Inspect Warehouses module", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const pending: Promise<void>[] = [];
  const main = page.getByRole("main");
  const listener = (r: Response) => {
    const u = new URL(r.url());
    if (r.request().method() !== "GET" || !u.pathname.startsWith("/api/"))
      return;
    console.log("API:", r.status(), u.pathname + u.search);
    if (/warehouse|branch|location|inventory|asset|address/i.test(u.pathname)) {
      pending.push(
        (async () => {
          console.log(
            "WAREHOUSE API:",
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
    console.log("\n========== " + label + " ==========");
    console.log("URL:", page.url());
    console.log(await page.locator("body").ariaSnapshot({ timeout: 5000 }));
    console.log(
      "CONTROLS:",
      JSON.stringify(
        await page
          .locator(
            "main button,main input,main select,main a,[role=dialog] button,[role=dialog] input,[role=dialog] select,[role=dialog] textarea,[role=tab]",
          )
          .filter({ visible: true })
          .evaluateAll((es) =>
            es.map((e) => ({
              tag: e.tagName,
              text: e.textContent?.trim(),
              id: e.id,
              role: e.getAttribute("role"),
              type: e.getAttribute("type"),
              placeholder: e.getAttribute("placeholder"),
              title: e.getAttribute("title"),
              ariaLabel: e.getAttribute("aria-label"),
              disabled:
                e.hasAttribute("disabled") ||
                e.getAttribute("aria-disabled") === "true",
              readOnly: e.hasAttribute("readonly"),
              required: e.hasAttribute("required"),
              maxLength: e.getAttribute("maxlength"),
              min: e.getAttribute("min"),
              max: e.getAttribute("max"),
              icons: Array.from(e.querySelectorAll("svg")).map((s) =>
                s.getAttribute("class"),
              ),
            })),
          ),
        null,
        2,
      ),
    );
    await test.info().attach(label, {
      body: await page.screenshot({ fullPage: true, timeout: 5000 }),
      contentType: "image/png",
    });
  }
  try {
    await openAssetList(page);
    await page
      .getByRole("complementary")
      .getByRole("button", { name: "Warehouses", exact: true })
      .click();
    await expect(
      page.getByRole("banner").getByRole("heading", { name: /Warehouse/i }),
    ).toBeVisible({ timeout: 20000 });
    // Diagnostic settling period, not a functional assertion.
    await page.waitForTimeout(2000);
    await snapshot("WAREHOUSE OVERVIEW");
    const combos = main.getByRole("combobox").filter({ visible: true });
    for (let i = 0; i < (await combos.count()); i++) {
      const c = combos.nth(i);
      if (
        !(await c.isEnabled()) ||
        (await c.getAttribute("role")) !== "combobox"
      )
        continue;
      await c.click({ timeout: 5000 });
      const options = page.getByRole("option").filter({ visible: true });
      await options
        .first()
        .waitFor({ state: "visible", timeout: 3000 })
        .catch(() => undefined);
      console.log("COMBO OPTIONS:", i, await options.allTextContents());
      await page.keyboard.press("Escape");
    }
    // Open only explicit form/filter launchers; never submit or sync.
    for (const name of [/^Filters?\b/i, /^(Add|Create|New) Warehouse$/i]) {
      const button = main
        .getByRole("button", { name })
        .filter({ visible: true });
      if ((await button.count()) === 1 && (await button.isEnabled())) {
        const label = await button.innerText();
        await button.click({ timeout: 5000 });
        await page.waitForTimeout(1000);
        await snapshot(label);
        const dialog = page.getByRole("dialog").filter({ visible: true });
        const cancel = dialog.getByRole("button", {
          name: "Cancel",
          exact: true,
        });
        if ((await cancel.count()) === 1) await cancel.click({ timeout: 5000 });
        else await page.keyboard.press("Escape");
      }
    }
    const table = main.getByRole("table").filter({ visible: true }).first();
    if (await table.count()) {
      const rows = table.locator("tbody tr");
      console.log("ROW COUNT:", await rows.count());
      if (await rows.count()) {
        const row = rows.first();
        console.log("FIRST ROW HTML:", await row.evaluate((e) => e.outerHTML));
        const cell = row.getByRole("cell").first();
        const clickable =
          (await row.evaluate(
            (e) => getComputedStyle(e).cursor === "pointer",
          )) ||
          (await cell.evaluate(
            (e) => getComputedStyle(e).cursor === "pointer",
          ));
        console.log("CLICKABLE ROW:", clickable);
        if (
          clickable &&
          !/No Data Available|No warehouses found/i.test(await row.innerText())
        ) {
          await cell.click({ timeout: 5000 });
          await page.waitForTimeout(1500);
          await snapshot("WAREHOUSE DETAILS");
          const tabs = main.getByRole("tab").filter({ visible: true });
          console.log("DETAIL TABS:", await tabs.allTextContents());
          for (const label of [
            "Overview",
            "Assets",
            "Inventory",
            "Trucks",
            "Locations",
            "Address",
          ]) {
            const tab = main.getByRole("tab", { name: label, exact: true });
            if ((await tab.count()) === 1 && (await tab.isEnabled())) {
              await tab.click({ timeout: 5000 });
              await page.waitForTimeout(1000);
              await snapshot("WAREHOUSE TAB " + label);
            }
          }
        }
      }
    }
    console.log(
      "CARD CANDIDATES:",
      JSON.stringify(
        await main
          .locator("article,[data-slot=card],[class*=cursor-pointer]")
          .filter({ visible: true })
          .evaluateAll((es) =>
            es.slice(0, 20).map((e) => ({
              tag: e.tagName,
              text: e.textContent?.trim(),
              className: e.getAttribute("class"),
            })),
          ),
        null,
        2,
      ),
    );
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
