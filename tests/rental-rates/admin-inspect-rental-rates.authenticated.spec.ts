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
    .locator(
      "button, input, select, textarea, [role=combobox], [role=tab], [role=checkbox], [role=radio], a",
    )
    .filter({ visible: true })
    .evaluateAll((elements) =>
      elements.map((e) => ({
        tag: e.tagName,
        id: e.id,
        text: e.textContent?.trim(),
        role: e.getAttribute("role"),
        type: e.getAttribute("type"),
        placeholder: e.getAttribute("placeholder"),
        title: e.getAttribute("title"),
        ariaLabel: e.getAttribute("aria-label"),
        disabled:
          e.hasAttribute("disabled") ||
          e.getAttribute("aria-disabled") === "true",
        required: e.hasAttribute("required"),
        min: e.getAttribute("min"),
        max: e.getAttribute("max"),
        step: e.getAttribute("step"),
        maxLength: e.getAttribute("maxlength"),
        value:
          e instanceof HTMLInputElement || e instanceof HTMLTextAreaElement
            ? e.value
            : undefined,
        checked: e.getAttribute("aria-checked"),
        icons: Array.from(e.querySelectorAll("svg")).map((s) =>
          s.getAttribute("class"),
        ),
      })),
    );
}

async function inspectDialog(page: Page, label: string) {
  const dialog = page.getByRole("dialog").filter({ visible: true });
  await expect(dialog).toHaveCount(1, { timeout: 8000 });
  console.log(`\n========== ${label} ==========`);
  console.log(await dialog.ariaSnapshot());
  console.log(JSON.stringify(await controls(dialog), null, 2));
  const combos = dialog.getByRole("combobox").filter({ visible: true });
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
      .waitFor({ state: "visible", timeout: 2500 })
      .catch(() => {});
    console.log("DROPDOWN OPTIONS", i, await options.allTextContents());
    await page.keyboard.press("Escape");
    if (!(await dialog.isVisible())) {
      console.log(
        "Dialog closed while inspecting options; remaining fields not inspected.",
      );
      return;
    }
  }
  const cancel = dialog.getByRole("button", { name: "Cancel", exact: true });
  const close = dialog.getByRole("button", { name: "Close", exact: true });
  if ((await cancel.count()) === 1) await cancel.click();
  else if ((await close.count()) === 1) await close.click();
  else await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
}

async function inspectScreen(page: Page, label: string) {
  const main = page.getByRole("main");
  await expect(main).toBeVisible();
  await expect(main.getByText(/^Loading/i)).toHaveCount(0, { timeout: 15000 });
  console.log(`\n========== ${label} ==========`);
  console.log("URL:", page.url());
  console.log(await main.ariaSnapshot());
  console.log("CONTROLS:", JSON.stringify(await controls(main), null, 2));
  console.log(
    "TABLES:",
    JSON.stringify(
      await main.getByRole("table").evaluateAll((tables) =>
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
  const creates = main
    .getByRole("button", { name: /^(Add|Create|New)\b/i })
    .filter({ visible: true });
  const names = (await creates.allTextContents()).map((s) => s.trim());
  console.log("CREATE ACTIONS:", names);
  for (const name of names) {
    if (!name) continue;
    const button = main.getByRole("button", { name, exact: true });
    if ((await button.count()) !== 1 || !(await button.isEnabled())) continue;
    const originalUrl = page.url();
    await button.click();
    const dialog = page.getByRole("dialog").filter({ visible: true });
    await dialog
      .first()
      .waitFor({ state: "visible", timeout: 4000 })
      .catch(() => {});
    if ((await dialog.count()) === 1)
      await inspectDialog(page, `${label} - ${name}`);
    else {
      console.log(
        "NON-DIALOG CREATE STATE:",
        await page.getByRole("main").ariaSnapshot(),
      );
      console.log(
        JSON.stringify(await controls(page.getByRole("main")), null, 2),
      );
      // Stop this screen inspection rather than guessing how to return from a new form.
      console.log("Original URL:", originalUrl, "Current URL:", page.url());
      return;
    }
  }
  const tables = main.getByRole("table");
  for (let i = 0; i < (await tables.count()); i++) {
    const row = tables.nth(i).locator("tbody tr").first();
    if (!(await row.count())) continue;
    console.log("FIRST ROW:", await row.ariaSnapshot());
    console.log("ROW CONTROLS:", JSON.stringify(await controls(row), null, 2));
    const edit = row
      .locator(
        "button:has(svg.lucide-pencil), button:has(svg.lucide-pencil-line), button:has(svg.lucide-square-pen)",
      )
      .or(row.getByRole("button", { name: /^Edit$/i }))
      .filter({ visible: true });
    if ((await edit.count()) !== 1 || !(await edit.isEnabled())) continue;
    await edit.click();
    const dialog = page.getByRole("dialog").filter({ visible: true });
    await dialog
      .first()
      .waitFor({ state: "visible", timeout: 4000 })
      .catch(() => {});
    if ((await dialog.count()) === 1)
      await inspectDialog(page, `${label} - EDIT TABLE ${i + 1}`);
    else {
      console.log("NON-DIALOG EDIT STATE:", await main.ariaSnapshot());
      return;
    }
  }
}

async function inspectTabs(page: Page, label: string) {
  await inspectScreen(page, label);
  const main = page.getByRole("main");
  const tabs = main.getByRole("tab").filter({ visible: true });
  const names = (await tabs.allTextContents()).map((s) => s.trim());
  console.log("DISCOVERED TABS:", names);
  for (const name of names) {
    const tab = main.getByRole("tab", { name, exact: true });
    if (
      (await tab.count()) !== 1 ||
      (await tab.getAttribute("aria-selected")) === "true"
    )
      continue;
    await tab.click();
    await expect(tab).toHaveAttribute("aria-selected", "true");
    await inspectScreen(page, `${label} - ${name}`);
  }
}

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Rental Rates
 * Objective: Verify Inspect Rental Rates management using the explicit actions and assertions in this test.
 * Steps: Follow the Inspect Rental Rates management flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - Inspect Rental Rates management", async ({ page }) => {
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
      })().catch((e) => {
        console.log("Response capture error:", String(e));
      }),
    );
  };
  await openAssetList(page);
  page.on("response", onResponse);
  try {
    const nav = page.getByRole("navigation");
    const rental = nav.getByRole("button", {
      name: "Rental Rates",
      exact: true,
    });
    await expect(rental).toBeVisible();
    const before = await nav.getByRole("button").allTextContents();
    await rental.click();
    console.log("RENTAL NAVIGATION:", await nav.ariaSnapshot());
    const after = await nav.getByRole("button").allTextContents();
    const children = after
      .map((s) => s.trim())
      .filter((s) => s && !before.map((v) => v.trim()).includes(s));
    console.log("DISCOVERED SUBMENU:", children);
    if (children.length) {
      for (const name of children) {
        const button = nav.getByRole("button", { name, exact: true });
        if (!(await button.isVisible())) await rental.click();
        await expect(button).toBeVisible();
        await button.click();
        await inspectTabs(page, `RENTAL RATES - ${name}`);
      }
    } else {
      await inspectTabs(page, "RENTAL RATES INITIAL SCREEN");
    }
    await page.screenshot({
      path: test.info().outputPath("rental-rates-screen.png"),
      fullPage: true,
    });
  } finally {
    page.off("response", onResponse);
    await Promise.allSettled(pending);
    console.log("\n========== CAPTURED API RESPONSES ==========");
    console.log(JSON.stringify(responses, null, 2));
    console.log("\n========== BLOCKED WRITES ==========");
    console.log(JSON.stringify(writes, null, 2));
    await test.info().attach("rental-rates-inspection", {
      body: JSON.stringify({ responses, writes }, null, 2),
      contentType: "application/json",
    });
    expect(writes).toHaveLength(0);
  }
});
