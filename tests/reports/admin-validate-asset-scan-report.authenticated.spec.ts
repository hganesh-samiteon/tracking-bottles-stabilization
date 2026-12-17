import { test, expect, type Page } from "@playwright/test";
import { openAssetList } from "../../helpers/asset-list-filter.helper";
test.use({ serviceWorkers: "block" });
const endpoint = "/api/proxy/reports/scan-verification-audit";
type Audit = {
  totals: { scans: number; valid: number; invalid: number };
  users: {
    userId: number;
    userName: string;
    email: string;
    role: string;
    validCount: number;
    invalidCount: number;
    groups: {
      count: number;
      valid: boolean;
      scans: { id: number; valid: boolean }[];
    }[];
  }[];
};
const main = (p: Page) => p.getByRole("main");
const table = (p: Page) => main(p).getByRole("table").first();
const rows = (p: Page) =>
  table(p)
    .locator("tbody tr")
    .filter({ has: p.locator("td:nth-child(6)") });
async function safe(p: Page, fn: () => Promise<void>) {
  const writes: string[] = [];
  await p.context().route("**/*", async (r) => {
    const q = r.request(),
      u = new URL(q.url());
    if (["GET", "HEAD", "OPTIONS"].includes(q.method())) {
      await r.continue();
      return;
    }
    if (
      !(
        u.origin === "https://events.mapbox.com" &&
        u.pathname === "/events/v2" &&
        q.method() === "POST"
      )
    )
      writes.push(`${q.method()} ${u.pathname}`);
    await r.abort("blockedbyclient");
  });
  try {
    await fn();
  } finally {
    console.log("UNEXPECTED WRITES:", writes);
    expect.soft(writes).toEqual([]);
  }
}
async function open(p: Page) {
  await openAssetList(p);
  const s = p.getByRole("complementary");
  await s.getByRole("button", { name: "Reports", exact: true }).click();
  const pending = p.waitForResponse(
    (r) =>
      new URL(r.url()).pathname === endpoint && r.request().method() === "GET",
    { timeout: 25000 },
  );
  const [r] = await Promise.all([
    pending,
    s.getByRole("button", { name: "Asset Scan Report", exact: true }).click(),
  ]);
  expect(r.status()).toBe(200);
  const b = await r.json();
  expect(b.success).toBe(true);
  const d = b.data as Audit;
  await expect(table(p).getByRole("columnheader")).toHaveText([
    "User",
    "Email",
    "Role",
    "Valid",
    "Invalid",
    "Total",
  ]);
  await expect(rows(p)).toHaveCount(Math.min(d.users.length, 20));
  console.log("AUDIT TOTALS:", d.totals, "USERS:", d.users.length);
  return d;
}
async function totals(p: Page, d: Audit) {
  for (const [label, value] of [
    ["Total scans", d.totals.scans],
    ["Valid", d.totals.valid],
    ["Invalid", d.totals.invalid],
  ] as const) {
    await expect(main(p)).toContainText(
      new RegExp(`${label}\\s*${value}(?!\\d)`),
    );
  }
}
async function mapping(p: Page, d: Audit) {
  const sorted = [...d.users].sort((a, b) =>
    a.userName.localeCompare(b.userName),
  );
  for (const [i, u] of sorted.slice(0, 20).entries()) {
    await expect(rows(p).nth(i).getByRole("cell")).toHaveText([
      u.userName,
      u.email,
      u.role,
      String(u.validCount),
      String(u.invalidCount),
      String(u.validCount + u.invalidCount),
    ]);
  }
}
/**
 * Test ID: REP-21
 * Role: Admin
 * Module: Reports
 * Objective: Verify REP-21 - Scan report navigation and defaults using the explicit actions and assertions in this test.
 * Steps: Follow the REP-21 - Scan report navigation and defaults flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - REP-21 - Scan report navigation and defaults", async ({
  page: p,
}) =>
  safe(p, async () => {
    await open(p);
    expect(new URL(p.url()).searchParams.get("view")).toBe("Asset Scan Report");
    await expect(
      main(p).getByRole("button", { name: "Export", exact: true }),
    ).toBeDisabled();
    await expect(
      main(p).getByRole("button", { name: "Reset Filters", exact: true }),
    ).toBeEnabled();
    const dates = main(p).getByPlaceholder("MM/DD/YYYY");
    await expect(dates).toHaveCount(2);
    for (const d of await dates.all()) await expect(d).toHaveValue("");
    await expect(
      main(p).getByRole("button", { name: "All Users", exact: true }),
    ).toBeVisible();
    await expect(main(p).getByRole("combobox").first()).toContainText(
      "All Order Types",
    );
  }));
/**
 * Test ID: REP-22
 * Role: Admin
 * Module: Reports
 * Objective: Verify REP-22 - Audit summary arithmetic and user mapping using the explicit actions and assertions in this test.
 * Steps: Follow the REP-22 - Audit summary arithmetic and user mapping flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - REP-22 - Audit summary arithmetic and user mapping", async ({
  page: p,
}) =>
  safe(p, async () => {
    const d = await open(p);
    expect(d.totals.scans).toBe(d.totals.valid + d.totals.invalid);
    expect(d.users.reduce((n, u) => n + u.validCount, 0)).toBe(d.totals.valid);
    expect(d.users.reduce((n, u) => n + u.invalidCount, 0)).toBe(
      d.totals.invalid,
    );
    expect(new Set(d.users.map((u) => u.userId)).size).toBe(d.users.length);
    await totals(p, d);
    await mapping(p, d);
  }));
/**
 * Test ID: REP-23
 * Role: Admin
 * Module: Reports
 * Objective: Verify REP-23 - Scan group consistency using the explicit actions and assertions in this test.
 * Steps: Follow the REP-23 - Scan group consistency flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - REP-23 - Scan group consistency", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    expect(d.users.length).toBeGreaterThan(0);
    for (const u of d.users) {
      expect(u.groups.reduce((n, g) => n + g.count, 0)).toBe(
        u.validCount + u.invalidCount,
      );
      expect(
        u.groups.filter((g) => g.valid).reduce((n, g) => n + g.count, 0),
      ).toBe(u.validCount);
      expect(
        u.groups.filter((g) => !g.valid).reduce((n, g) => n + g.count, 0),
      ).toBe(u.invalidCount);
      for (const g of u.groups) {
        expect(g.count).toBe(g.scans.length);
        expect(g.scans.every((s) => s.valid === g.valid)).toBe(true);
      }
    }
    await mapping(p, d);
  }));
/**
 * Test ID: REP-24
 * Role: Admin
 * Module: Reports
 * Objective: Verify REP-24 - Page size and order type controls using the explicit actions and assertions in this test.
 * Steps: Follow the REP-24 - Page size and order type controls flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - REP-24 - Page size and order type controls", async ({
  page: p,
}) =>
  safe(p, async () => {
    const d = await open(p);
    const combo = main(p).getByRole("combobox").last();
    await expect(combo).toContainText("20");
    for (const size of [10, 50, 100, 20]) {
      await combo.click();
      await p.getByRole("option", { name: String(size), exact: true }).click();
      await expect(combo).toContainText(String(size));
      await expect(rows(p)).toHaveCount(Math.min(d.users.length, size));
    }
    const order = main(p).getByRole("combobox").first();
    await order.click();
    const options = p.getByRole("option");
    await expect(options.first()).toBeVisible();
    const labels = await options.allTextContents();
    console.log("ORDER TYPE OPTIONS:", labels);
    expect(labels.length).toBeGreaterThan(1);
    await p.keyboard.press("Escape");
    await expect(order).toContainText("All Order Types");
    await totals(p, d);
  }));
