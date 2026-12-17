import {
  test,
  expect,
  type Page,
  type Locator,
  type Response,
} from "@playwright/test";
import { openAssetList } from "../../helpers/asset-list-filter.helper";
import { protectAssetEditRequests } from "../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });

async function controls(root: Locator) {
  return root
    .locator("button, input, select, [role=combobox], [role=tab], a")
    .filter({ visible: true })
    .evaluateAll((elements) =>
      elements.map((e) => ({
        tag: e.tagName,
        text: e.textContent?.trim(),
        role: e.getAttribute("role"),
        placeholder: e.getAttribute("placeholder"),
        title: e.getAttribute("title"),
        ariaLabel: e.getAttribute("aria-label"),
        disabled:
          e.hasAttribute("disabled") ||
          e.getAttribute("aria-disabled") === "true",
        icons: Array.from(e.querySelectorAll("svg")).map((s) =>
          s.getAttribute("class"),
        ),
      })),
    );
}

async function snapshot(page: Page, label: string, root: Locator) {
  console.log(`\n========== ${label} ==========`);
  console.log("URL:", page.url());
  console.log(await root.ariaSnapshot());
  console.log("CONTROLS:", JSON.stringify(await controls(root), null, 2));
  console.log(
    "TABLES:",
    JSON.stringify(
      await root.getByRole("table").evaluateAll((tables) =>
        tables.map((t) => ({
          headers: Array.from(t.querySelectorAll("th")).map((e) =>
            e.textContent?.trim(),
          ),
          rowCount: t.querySelectorAll("tbody tr").length,
          rows: Array.from(t.querySelectorAll("tbody tr"))
            .slice(0, 10)
            .map((r) =>
              Array.from(r.querySelectorAll("td")).map((c) =>
                c.textContent?.trim(),
              ),
            ),
        })),
      ),
      null,
      2,
    ),
  );
}

async function inspectListing(page: Page, label: string) {
  const main = page.getByRole("main");
  await expect(main).toBeVisible();
  await expect(main.getByText(/^Loading/i)).toHaveCount(0, { timeout: 20000 });
  await snapshot(page, label, main);
  const filters = main
    .getByRole("button", { name: /^(Filters?|Filter Orders)$/i })
    .filter({ visible: true });
  if ((await filters.count()) === 1 && (await filters.isEnabled())) {
    await filters.click();
    const dialog = page.getByRole("dialog").filter({ visible: true });
    await dialog
      .first()
      .waitFor({ state: "visible", timeout: 3000 })
      .catch(() => {});
    const root = (await dialog.count()) === 1 ? dialog : main;
    await snapshot(page, `${label} - FILTERS`, root);
    const combos = root.getByRole("combobox").filter({ visible: true });
    for (let i = 0; i < (await combos.count()); i++) {
      const combo = combos.nth(i);
      if (!(await combo.isEnabled())) continue;
      if (await combo.evaluate((e) => e.tagName === "SELECT")) {
        console.log(
          "NATIVE OPTIONS",
          i,
          await combo.locator("option").allTextContents(),
        );
        continue;
      }
      await combo.click();
      const options = page.getByRole("option").filter({ visible: true });
      await options
        .first()
        .waitFor({ state: "visible", timeout: 2000 })
        .catch(() => {});
      console.log("FILTER OPTIONS", i, await options.allTextContents());
      await page.keyboard.press("Escape");
      if (root === dialog && !(await dialog.isVisible())) break;
    }
    if ((await dialog.count()) === 1) {
      const close = dialog
        .getByRole("button", { name: /^(Cancel|Close)$/i })
        .filter({ visible: true });
      if ((await close.count()) > 0) await close.first().click();
      else await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
    } else if (
      (await filters.count()) === 1 &&
      (await filters.getAttribute("aria-expanded")) === "true"
    ) {
      await filters.click();
    }
  }
}

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Orders
 * Objective: Verify Inspect Orders listing and filters using the explicit actions and assertions in this test.
 * Steps: Follow the Inspect Orders listing and filters flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - Inspect Orders listing and filters", async ({ page }) => {
  test.setTimeout(120000);
  const writes = await protectAssetEditRequests(page);
  const responses: unknown[] = [];
  const pending: Promise<void>[] = [];
  const onResponse = (response: Response) => {
    const url = new URL(response.url());
    if (
      !url.pathname.startsWith("/api/proxy/") ||
      response.request().method() !== "GET"
    )
      return;
    pending.push(
      (async () => {
        const body = await response.json().catch(() => "Non-JSON response");
        responses.push({
          method: "GET",
          endpoint: url.pathname + url.search,
          status: response.status(),
          body,
        });
      })().catch((e) => console.log("Response capture error:", String(e))),
    );
  };
  await openAssetList(page);
  page.on("response", onResponse);
  try {
    const nav = page.getByRole("navigation");
    const orders = nav.getByRole("button", { name: "Orders", exact: true });
    await expect(orders).toBeVisible();
    const before = (await nav.getByRole("button").allTextContents()).map((s) =>
      s.trim(),
    );
    await orders.click();
    console.log("ORDERS NAVIGATION:", await nav.ariaSnapshot());
    const after = (await nav.getByRole("button").allTextContents()).map((s) =>
      s.trim(),
    );
    const children = after.filter((s) => s && !before.includes(s));
    console.log("DISCOVERED SUBMENU:", children);
    if (children.length) {
      // Only inspect newly revealed Orders navigation buttons, not row actions.
      for (const name of children) {
        const button = nav.getByRole("button", { name, exact: true });
        if (!(await button.isVisible())) await orders.click();
        await expect(button).toBeVisible();
        await button.click();
        await expect(
          page.getByRole("heading", { name, exact: true }).first(),
        ).toBeVisible({ timeout: 15000 });
        await inspectListing(page, `ORDERS - ${name}`);
      }
    } else {
      await expect(
        page.getByRole("heading", { name: "Orders", exact: true }).first(),
      ).toBeVisible({ timeout: 15000 });
      await inspectListing(page, "ORDERS INITIAL LISTING");
    }
    await page.screenshot({
      path: test.info().outputPath("orders-listing.png"),
      fullPage: true,
    });
  } finally {
    page.off("response", onResponse);
    await Promise.allSettled(pending);
    console.log("\n========== CAPTURED API RESPONSES ==========");
    console.log(JSON.stringify(responses, null, 2));
    console.log("\n========== BLOCKED WRITES ==========");
    console.log(JSON.stringify(writes, null, 2));
    await test.info().attach("orders-inspection", {
      body: JSON.stringify({ responses, writes }, null, 2),
      contentType: "application/json",
    });
    expect(writes).toHaveLength(0);
  }
});
