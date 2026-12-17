import { test, expect, type Response } from "@playwright/test";
import { openAssetList } from "../../helpers/asset-list-filter.helper";
import { protectAssetEditRequests } from "../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(120000);

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Users
 * Objective: Verify Inspect Users module using the explicit actions and assertions in this test.
 * Steps: Follow the Inspect Users module flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - Inspect Users module", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const main = page.getByRole("main");
  const sidebar = page.getByRole("complementary");
  const pending: Promise<void>[] = [];
  const listener = (r: Response) => {
    const u = new URL(r.url());
    if (
      r.request().method() !== "GET" ||
      u.origin !== new URL(page.url()).origin ||
      !u.pathname.startsWith("/api/")
    )
      return;
    console.log("API:", r.status(), u.pathname + u.search);
    if (
      !/\/(users|roles|warehouses|drivers|permissions)(\/|$)/i.test(u.pathname)
    )
      return;
    pending.push(
      (async () => {
        const body: unknown = await r.json().catch(() => null);
        console.log(
          "USER API:",
          JSON.stringify(
            { endpoint: u.pathname + u.search, status: r.status(), body },
            (key, value) =>
              /password|token|secret|credential|authorization|cookie|licenseNumber/i.test(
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
  async function snapshot(label: string) {
    console.log("\n========== " + label + " ==========");
    console.log("URL:", page.url());
    console.log(await page.locator("body").ariaSnapshot({ timeout: 5000 }));
    console.log(
      "CONTROLS:",
      JSON.stringify(
        await page
          .locator(
            "main button, main input, main select, main a, [role=dialog] button, [role=dialog] input, [role=dialog] select, [role=dialog] textarea",
          )
          .filter({ visible: true })
          .evaluateAll((es) =>
            es.map((e) => ({
              tag: e.tagName,
              text: e.textContent?.trim(),
              id: e.id,
              type: e.getAttribute("type"),
              placeholder: e.getAttribute("placeholder"),
              role: e.getAttribute("role"),
              title: e.getAttribute("title"),
              ariaLabel: e.getAttribute("aria-label"),
              disabled:
                e.hasAttribute("disabled") ||
                e.getAttribute("aria-disabled") === "true",
              readOnly: e.hasAttribute("readonly"),
              required: e.hasAttribute("required"),
              minLength: e.getAttribute("minlength"),
              maxLength: e.getAttribute("maxlength"),
              pattern: e.getAttribute("pattern"),
              icons: Array.from(e.querySelectorAll("svg")).map((s) =>
                s.getAttribute("class"),
              ),
            })),
          ),
        null,
        2,
      ),
    );
  }
  async function options(scope: ReturnType<typeof page.locator>) {
    const combos = scope.getByRole("combobox").filter({ visible: true });
    const count = await combos.count();
    for (let i = 0; i < count; i++) {
      const c = combos.nth(i);
      if (!(await c.isEnabled())) continue;
      console.log("COMBO", i, await c.innerText({ timeout: 5000 }));
      if (await c.evaluate((e) => e.tagName === "SELECT")) {
        console.log("OPTIONS:", await c.locator("option").allTextContents());
        continue;
      }
      await c.click({ timeout: 5000 });
      const choices = page.getByRole("option").filter({ visible: true });
      await choices
        .first()
        .waitFor({ state: "visible", timeout: 3000 })
        .catch(() => undefined);
      console.log("OPTIONS:", await choices.allTextContents());
      await page.keyboard.press("Escape");
      if (!(await scope.isVisible())) break;
    }
  }
  async function closeDialog() {
    const d = page.getByRole("dialog").filter({ visible: true }).last();
    if (!(await d.count())) return;
    const cancel = d.getByRole("button", { name: "Cancel", exact: true });
    const close = d.getByRole("button", { name: "Close", exact: true });
    if ((await cancel.count()) === 1) await cancel.click({ timeout: 5000 });
    else if ((await close.count()) === 1) await close.click({ timeout: 5000 });
    else await page.keyboard.press("Escape");
  }
  try {
    await openAssetList(page);
    await sidebar
      .getByRole("button", { name: "User Management", exact: true })
      .click();
    const users = sidebar.getByRole("button", { name: "Users", exact: true });
    await expect(users).toBeVisible({ timeout: 15000 });
    if (new URL(page.url()).searchParams.get("view") !== "Users")
      await users.click();
    await expect(
      page.getByRole("banner").getByRole("heading", { name: /Users/i }),
    ).toBeVisible({ timeout: 20000 });
    // Diagnostic settling only; functional tests will use API and UI readiness checks.
    await page.waitForTimeout(2000);
    await snapshot("USERS OVERVIEW");
    await options(main);
    const filter = main
      .getByRole("button", { name: /^Filters?\b/i })
      .filter({ visible: true });
    if ((await filter.count()) === 1 && (await filter.isEnabled())) {
      await filter.click({ timeout: 5000 });
      await snapshot("USER FILTERS");
      const d = page.getByRole("dialog").filter({ visible: true }).last();
      if (await d.count()) {
        await options(d);
        await closeDialog();
      } else await page.keyboard.press("Escape");
    }
    const add = main
      .getByRole("button", { name: /^(Add|Create|New) (?:New )?User$/i })
      .filter({ visible: true });
    if ((await add.count()) === 1 && (await add.isEnabled())) {
      await add.click({ timeout: 5000 });
      await page.waitForTimeout(1200);
      await snapshot("ADD USER FORM");
      const d = page.getByRole("dialog").filter({ visible: true }).last();
      if (await d.count()) {
        await options(d);
        await closeDialog();
      } else {
        console.log("Creation form is not modal; returning to list.");
        await page.goBack();
      }
    }
    const table = main.getByRole("table").filter({ visible: true }).first();
    if (await table.count()) {
      const rows = table.locator("tbody tr");
      console.log("ROW COUNT:", await rows.count());
      if (await rows.count()) {
        const row = rows.first();
        console.log("FIRST ROW:", await row.ariaSnapshot({ timeout: 5000 }));
        console.log("FIRST ROW HTML:", await row.evaluate((e) => e.outerHTML));
        const edit = row.getByRole("button", { name: /^Edit(?: User)?$/i });
        if ((await edit.count()) === 1 && (await edit.isEnabled())) {
          await edit.click({ timeout: 5000 });
          await page.waitForTimeout(1200);
          await snapshot("EDIT USER FORM");
          await closeDialog();
        } else {
          const cell = row.getByRole("cell").first();
          if (
            (await row.evaluate(
              (e) => getComputedStyle(e).cursor === "pointer",
            )) ||
            (await cell.evaluate(
              (e) => getComputedStyle(e).cursor === "pointer",
            ))
          ) {
            await cell.click({ timeout: 5000 });
            await page.waitForTimeout(1200);
            await snapshot("USER DETAILS");
          }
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
    // Do not log mutation bodies: user management may contain credentials.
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
});
