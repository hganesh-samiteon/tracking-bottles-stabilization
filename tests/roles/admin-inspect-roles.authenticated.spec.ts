import { test, expect, type Response } from "@playwright/test";
import { openAssetList } from "../../helpers/asset-list-filter.helper";
import { protectAssetEditRequests } from "../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(90000);

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Roles
 * Objective: Verify Inspect Roles and permission matrix using the explicit actions and assertions in this test.
 * Steps: Follow the Inspect Roles and permission matrix flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - Inspect Roles and permission matrix", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const pending: Promise<void>[] = [];
  const listener = (r: Response) => {
    const u = new URL(r.url());
    if (
      r.request().method() !== "GET" ||
      u.origin !== new URL(page.url()).origin ||
      !/\/api\/proxy\/(roles|permissions|modules)(\/|$)/.test(u.pathname)
    )
      return;
    pending.push(
      (async () => {
        const body: unknown = await r.json().catch(() => null);
        console.log(
          "ROLE API:",
          JSON.stringify(
            { endpoint: u.pathname + u.search, status: r.status(), body },
            (key, value) =>
              /password|token|secret|credential|authorization|cookie/i.test(key)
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
  const dialog = () =>
    page.getByRole("dialog").filter({ visible: true }).last();
  async function snapshot(label: string) {
    console.log("\n========== " + label + " ==========");
    console.log("URL:", page.url());
    console.log(await page.locator("body").ariaSnapshot({ timeout: 5000 }));
    console.log(
      "CONTROLS:",
      JSON.stringify(
        await page
          .locator(
            "main button, main input, main select, [role=dialog] button, [role=dialog] input, [role=dialog] textarea, [role=dialog] select, [role=checkbox], [role=switch]",
          )
          .filter({ visible: true })
          .evaluateAll((es) =>
            es.map((e) => ({
              tag: e.tagName,
              id: e.id,
              text: e.textContent?.trim(),
              role: e.getAttribute("role"),
              type: e.getAttribute("type"),
              placeholder: e.getAttribute("placeholder"),
              ariaLabel: e.getAttribute("aria-label"),
              checked: e.getAttribute("aria-checked"),
              disabled:
                e.hasAttribute("disabled") ||
                e.getAttribute("aria-disabled") === "true",
              required: e.hasAttribute("required"),
              min: e.getAttribute("min"),
              max: e.getAttribute("max"),
              maxLength: e.getAttribute("maxlength"),
              readOnly: e.hasAttribute("readonly"),
              title: e.getAttribute("title"),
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
  async function close() {
    const d = dialog();
    if (!(await d.count())) return;
    const cancel = d.getByRole("button", { name: "Cancel", exact: true });
    const closeButton = d.getByRole("button", { name: "Close", exact: true });
    if ((await cancel.count()) === 1) await cancel.click({ timeout: 5000 });
    else if ((await closeButton.count()) === 1)
      await closeButton.click({ timeout: 5000 });
    else await page.keyboard.press("Escape");
    await expect(
      page.getByRole("dialog").filter({ visible: true }),
    ).toHaveCount(0, { timeout: 5000 });
  }
  try {
    await openAssetList(page);
    await sidebar
      .getByRole("button", { name: "User Management", exact: true })
      .click();
    const roles = sidebar.getByRole("button", { name: "Roles", exact: true });
    await expect(roles).toBeVisible();
    const response = page.waitForResponse(
      (r) =>
        r.request().method() === "GET" &&
        new URL(r.url()).pathname === "/api/proxy/roles",
      { timeout: 25000 },
    );
    await roles.click();
    expect((await response).status()).toBe(200);
    await expect(
      page
        .getByRole("banner")
        .getByRole("heading", { name: "Roles", exact: true }),
    ).toBeVisible();
    await expect(main.getByRole("table").first()).toBeVisible({
      timeout: 20000,
    });
    await page.waitForTimeout(1200);
    await snapshot("ROLES OVERVIEW");
    const add = main.getByRole("button", { name: /^Add Role$/i });
    if ((await add.count()) === 1 && (await add.isEnabled())) {
      await add.click({ timeout: 5000 });
      await page.waitForTimeout(1200);
      await snapshot("ADD ROLE FORM");
      await close();
    }
    const rows = main.getByRole("table").first().locator("tbody tr");
    console.log("ROLE ROW COUNT:", await rows.count());
    if (await rows.count()) {
      const row = rows.first();
      console.log("FIRST ROLE ROW:", await row.ariaSnapshot({ timeout: 5000 }));
      console.log(
        "FIRST ROLE ROW HTML:",
        await row.evaluate((e) => e.outerHTML),
      );
      const edit = row.getByRole("button", { name: /^Edit(?: Role)?$/i }).or(
        row.locator("button").filter({
          has: page.locator(
            "svg.lucide-pencil, svg.lucide-pencil-line, svg.lucide-square-pen",
          ),
        }),
      );
      if ((await edit.count()) === 1 && (await edit.isEnabled())) {
        await edit.click({ timeout: 5000 });
        await page.waitForTimeout(1500);
        await snapshot("EDIT ROLE AND PERMISSIONS");
        await close();
      } else if (
        (await row.evaluate((e) => getComputedStyle(e).cursor === "pointer")) ||
        (await row
          .getByRole("cell")
          .first()
          .evaluate((e) => getComputedStyle(e).cursor === "pointer"))
      ) {
        await row.getByRole("cell").first().click({ timeout: 5000 });
        await page.waitForTimeout(1500);
        await snapshot("ROLE DETAILS AND PERMISSIONS");
      } else
        console.log(
          "No confirmed safe edit or details control; inspect row HTML for next step.",
        );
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
});
