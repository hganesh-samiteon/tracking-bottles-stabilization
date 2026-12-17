import { test, expect, type Response } from "@playwright/test";
import { openAssetList } from "../../../helpers/asset-list-filter.helper";
import { protectAssetEditRequests } from "../../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(120000);

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Reports Diagnostics
 * Objective: Verify Inspect Reports screens and read APIs using the explicit actions and assertions in this test.
 * Steps: Follow the Inspect Reports screens and read APIs flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test(
  "Admin - Inspect Reports screens and read APIs",
  { tag: ["@diagnostic", "@admin", "@ui", "@api"] },
  async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const pending: Promise<void>[] = [];
  const listener = (r: Response) => {
    const u = new URL(r.url());
    if (
      r.request().method() !== "GET" ||
      u.origin !== new URL(page.url()).origin ||
      !/\/api\/proxy\/(reports|warehouses|asset-types|products)(\/|$)/.test(
        u.pathname,
      )
    )
      return;
    pending.push(
      (async () => {
        const body: unknown = await r.json().catch(() => null);
        console.log(
          "REPORT API:",
          JSON.stringify(
            { endpoint: u.pathname + u.search, status: r.status(), body },
            (key, value) =>
              /password|token|secret|credential|authorization|cookie|email|phone|signature|licenseNumber/i.test(
                key,
              )
                ? "[REDACTED]"
                : value,
          ),
        );
      })(),
    );
  };
  page.on("response", listener);
  const main = page.getByRole("main");
  const sidebar = page.getByRole("complementary");
  async function snapshot(label: string) {
    await page.waitForTimeout(1500);
    console.log("\n========== " + label + " ==========");
    console.log("URL:", page.url());
    console.log(await main.ariaSnapshot({ timeout: 10000 }));
    console.log(
      "CONTROLS:",
      JSON.stringify(
        await main
          .locator("button,input,select,[role=tab],[role=combobox]")
          .filter({ visible: true })
          .evaluateAll((es) =>
            es.map((e) => ({
              tag: e.tagName,
              text: e.textContent?.trim(),
              role: e.getAttribute("role"),
              placeholder: e.getAttribute("placeholder"),
              ariaLabel: e.getAttribute("aria-label"),
              title: e.getAttribute("title"),
              type: e.getAttribute("type"),
              disabled:
                e.hasAttribute("disabled") ||
                e.getAttribute("aria-disabled") === "true",
              icons: Array.from(e.querySelectorAll("svg")).map((s) =>
                s.getAttribute("class"),
              ),
            })),
          ),
      ),
    );
    console.log(
      "TABLE HEADERS:",
      await main.getByRole("columnheader").allTextContents(),
    );
    console.log("ROW COUNTS:", await main.locator("tbody tr").count());
  }
  try {
    await openAssetList(page);
    await sidebar.getByRole("button", { name: "Reports", exact: true }).click();
    await page.waitForTimeout(1500);
    console.log("REPORT NAVIGATION:", await sidebar.ariaSnapshot());
    await snapshot("REPORTS LANDING");
    // Only visit clearly report-named navigation controls; never click sync, export or mutation controls.
    const nav = sidebar.getByRole("button");
    const names = (await nav.allTextContents())
      .map((s) => s.trim())
      .filter(
        (s) =>
          /report|inventory|audit|rental|utilization|aging|history/i.test(s) &&
          !/^(Reports|Rental Rates)$/i.test(s),
      );
    const seen = new Set<string>();
    for (const label of names) {
      if (
        seen.has(label) ||
        /sync|export|download|delete|edit|create/i.test(label)
      )
        continue;
      seen.add(label);
      const b = sidebar.getByRole("button", { name: label, exact: true });
      if (
        (await b.count()) === 1 &&
        (await b.isVisible()) &&
        (await b.isEnabled())
      ) {
        await b.click({ timeout: 5000 });
        await snapshot("REPORT " + label);
      }
    }
    // Inspect report tabs on the currently selected screen without submitting filters.
    const tabs = await main.getByRole("tab").allTextContents();
    for (const label of tabs.map((s) => s.trim()).filter(Boolean)) {
      const tab = main.getByRole("tab", { name: label, exact: true });
      if ((await tab.count()) === 1 && (await tab.isEnabled())) {
        await tab.click({ timeout: 5000 });
        await snapshot("REPORT TAB " + label);
      }
    }
    const filter = main.getByRole("button", { name: /^Filters?$/i });
    if ((await filter.count()) === 1 && (await filter.isEnabled())) {
      await filter.click({ timeout: 5000 });
      console.log("FILTER SCREEN:", await page.locator("body").ariaSnapshot());
      const d = page.getByRole("dialog").filter({ visible: true }).last();
      if (await d.count()) {
        const cancel = d.getByRole("button", { name: "Cancel", exact: true });
        if ((await cancel.count()) === 1) await cancel.click({ timeout: 5000 });
        else await page.keyboard.press("Escape");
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
    console.log(
      "UNEXPECTED WRITES:",
      JSON.stringify(
        unexpected.map(({ method, origin, endpoint }) => ({
          method,
          origin,
          endpoint,
        })),
      ),
    );
    expect(unexpected).toHaveLength(0);
  }
  },
);
