import { test, expect, type Page, type Locator } from "@playwright/test";
import { openAssetList } from "../../helpers/asset-list-filter.helper";
test.use({ serviceWorkers: "block" });
const endpoint = "/api/proxy/reports/asset-inventory";
type Item = {
  type: string;
  typeId: number;
  isPallet: boolean;
  productCode: string | null;
  branch: string;
  branchId: number;
  counts: Record<string, number>;
  total: number;
};
type Report = {
  items: Item[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  filters: Record<string, unknown>;
};
const main = (p: Page) => p.getByRole("main");
const table = (p: Page) => main(p).getByRole("table").first();
const rows = (p: Page) =>
  table(p)
    .locator("tbody tr")
    .filter({ has: p.locator("td:nth-child(13)") });
const combo = (p: Page, i: number) => main(p).getByRole("combobox").nth(i);
const search = (p: Page) => main(p).getByRole("searchbox");
const keys = [
  "IN_HOUSE_EMPTY",
  "IN_HOUSE_FULL",
  "IN_HOUSE_PALLETS",
  "IN_TRANSIT",
  "LOADED",
  "WITH_CUSTOMER",
  "REFILLING",
  "LOST",
  "DAMAGED",
  "CONDEMNED",
];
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
async function capture(
  p: Page,
  action: () => Promise<unknown>,
  predicate: (u: URL) => boolean = () => true,
): Promise<Report> {
  const pending = p.waitForResponse(
    (r) => {
      const u = new URL(r.url());
      return (
        r.request().method() === "GET" &&
        u.origin === new URL(p.url()).origin &&
        u.pathname === endpoint &&
        predicate(u)
      );
    },
    { timeout: 25000 },
  );
  const [r] = await Promise.all([pending, action()]);
  expect(r.status()).toBe(200);
  const b = await r.json();
  expect(b.success).toBe(true);
  const d = b.data as Report;
  console.log(
    "REPORT:",
    new URL(r.url()).search,
    JSON.stringify(d.pagination),
    JSON.stringify(d.filters),
  );
  return d;
}
async function verify(p: Page, d: Report) {
  await expect(rows(p)).toHaveCount(d.items.length);
  await expect(main(p)).toContainText(
    new RegExp(`Results\\s*${d.pagination.total}\\s*rows?`),
  );
  for (let i = 0; i < d.items.length; i++) {
    const a = d.items[i];
    await expect(rows(p).nth(i).getByRole("cell")).toHaveText([
      a.type,
      a.productCode ?? "—",
      a.branch ?? "—",
      ...keys.map((k) => String(a.counts[k])),
    ]);
  }
}
async function open(p: Page) {
  await openAssetList(p);
  const s = p.getByRole("complementary");
  const d = await capture(
    p,
    async () => {
      await s.getByRole("button", { name: "Reports", exact: true }).click();
      const b = s.getByRole("button", { name: "Asset Reports", exact: true });
      await expect(b).toBeVisible();
      if (new URL(p.url()).searchParams.get("view") !== "Asset Reports")
        await b.click();
    },
    (u) => u.searchParams.get("page") === "1",
  );
  await expect(search(p)).toBeVisible();
  await verify(p, d);
  return d;
}
async function select(p: Page, c: Locator, label: string) {
  await c.click();
  const o = p.getByRole("option", { name: label, exact: true });
  await expect(o).toBeVisible();
  await o.click();
}
async function filter(p: Page, i: number, label: string) {
  return capture(p, () => select(p, combo(p, i), label));
}
async function query(p: Page, q: string) {
  return capture(
    p,
    () => search(p).fill(q),
    (u) => (u.searchParams.get("search") ?? "") === q,
  );
}
/**
 * Test ID: REP-01
 * Role: Admin
 * Module: Reports
 * Objective: Verify REP-01 - Report navigation using the explicit actions and assertions in this test.
 * Steps: Follow the REP-01 - Report navigation flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - REP-01 - Report navigation", async ({ page: p }) =>
  safe(p, async () => {
    await open(p);
    expect(new URL(p.url()).searchParams.get("view")).toBe("Asset Reports");
    for (const n of [
      "Asset Reports",
      "Customer Reports",
      "Vendor Reports",
      "Asset Scan Report",
    ])
      await expect(
        p
          .getByRole("complementary")
          .getByRole("button", { name: n, exact: true }),
      ).toBeVisible();
  }));
/**
 * Test ID: REP-02
 * Role: Admin
 * Module: Reports
 * Objective: Verify REP-02 - Headers and default controls using the explicit actions and assertions in this test.
 * Steps: Follow the REP-02 - Headers and default controls flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - REP-02 - Headers and default controls", async ({ page: p }) =>
  safe(p, async () => {
    await open(p);
    await expect(table(p).getByRole("columnheader")).toHaveText([
      "Type",
      "Product Code",
      "Location",
      "In-House (Empty)",
      "In-House (Full)",
      "In-House (Pallets)",
      "In-Transit",
      "Loaded",
      "With Customer",
      "Refilling",
      "Lost",
      "Damaged",
      "Condemned",
    ]);
    await expect(main(p).getByRole("combobox")).toHaveCount(7);
    for (const [i, t] of [
      "All Time",
      "All Branches",
      "All",
      "All",
      "All Types",
      "All Product Codes",
      "20",
    ].entries())
      await expect(combo(p, i)).toContainText(t);
    await expect(
      main(p).getByRole("button", { name: "Export", exact: true }),
    ).toBeDisabled();
  }));
/**
 * Test ID: REP-03
 * Role: Admin
 * Module: Reports
 * Objective: Verify REP-03 - Inventory counts and API mapping using the explicit actions and assertions in this test.
 * Steps: Follow the REP-03 - Inventory counts and API mapping flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - REP-03 - Inventory counts and API mapping", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    expect(d.items.length).toBeGreaterThan(0);
    for (const a of d.items) {
      for (const v of Object.values(a.counts)) {
        expect(Number.isInteger(v)).toBe(true);
        expect(v).toBeGreaterThanOrEqual(0);
      }
      expect(Object.values(a.counts).reduce((x, y) => x + y, 0)).toBe(a.total);
    }
  }));
/**
 * Test ID: REP-04
 * Role: Admin
 * Module: Reports
 * Objective: Verify REP-04 - Branch filter using the explicit actions and assertions in this test.
 * Steps: Follow the REP-04 - Branch filter flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - REP-04 - Branch filter", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    const a = d.items[0];
    const f = await filter(p, 1, a.branch);
    expect(f.items.length).toBeGreaterThan(0);
    expect(f.items.every((x) => x.branchId === a.branchId)).toBe(true);
    await verify(p, f);
  }));
/**
 * Test ID: REP-05
 * Role: Admin
 * Module: Reports
 * Objective: Verify REP-05 - Type filter using the explicit actions and assertions in this test.
 * Steps: Follow the REP-05 - Type filter flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - REP-05 - Type filter", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    const a = d.items[0];
    const f = await filter(p, 4, a.type);
    expect(f.items.length).toBeGreaterThan(0);
    expect(f.items.every((x) => x.typeId === a.typeId)).toBe(true);
    await verify(p, f);
  }));
/**
 * Test ID: REP-06
 * Role: Admin
 * Module: Reports
 * Objective: Verify REP-06 - Product code search using the explicit actions and assertions in this test.
 * Steps: Follow the REP-06 - Product code search flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - REP-06 - Product code search", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    const a = d.items.find((x) => x.productCode)!;
    expect(a).toBeTruthy();
    const f = await query(p, a.productCode!);
    expect(f.items.length).toBeGreaterThan(0);
    expect(f.items.every((x) => x.productCode === a.productCode)).toBe(true);
    await verify(p, f);
  }));
/**
 * Test ID: REP-07
 * Role: Admin
 * Module: Reports
 * Objective: Verify REP-07 - Invalid search and reset using the explicit actions and assertions in this test.
 * Steps: Follow the REP-07 - Invalid search and reset flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - REP-07 - Invalid search and reset", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    const f = await query(p, `NO-REPORT-${Date.now()}`);
    expect(f.items).toEqual([]);
    expect(f.pagination.total).toBe(0);
    await verify(p, f);
    await main(p)
      .getByRole("button", { name: "Reset Filters", exact: true })
      .click();
    await expect(search(p)).toHaveValue("");
    for (const [i, t] of [
      "All Time",
      "All Branches",
      "All",
      "All",
      "All Types",
      "All Product Codes",
      "20",
    ].entries())
      await expect(combo(p, i)).toContainText(t);
    await verify(p, d);
    console.log(
      "RESET VERIFIED: original report rows and total restored:",
      d.pagination.total,
    );
  }));
/**
 * Test ID: REP-08
 * Role: Admin
 * Module: Reports
 * Objective: Verify REP-08 - Pagination forward and back using the explicit actions and assertions in this test.
 * Steps: Follow the REP-08 - Pagination forward and back flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - REP-08 - Pagination forward and back", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    expect(d.pagination.totalPages).toBeGreaterThan(1);
    const buttons = main(p).getByRole("button");
    const f = await capture(
      p,
      () =>
        buttons
          .filter({ hasText: /^2$/ })
          .filter({ hasNot: p.locator("td") })
          .last()
          .click(),
      (u) => u.searchParams.get("page") === "2",
    );
    await verify(p, f);
    const back = await capture(
      p,
      () => buttons.filter({ hasText: /^1$/ }).last().click(),
      (u) => u.searchParams.get("page") === "1",
    );
    await verify(p, back);
  }));
/**
 * Test ID: REP-09
 * Role: Admin
 * Module: Reports
 * Objective: Verify REP-09 - Page sizes using the explicit actions and assertions in this test.
 * Steps: Follow the REP-09 - Page sizes flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - REP-09 - Page sizes", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    for (const size of [10, 50, 100, 20]) {
      const f = await capture(
        p,
        () => select(p, combo(p, 6), String(size)),
        (u) => u.searchParams.get("limit") === String(size),
      );
      expect(f.pagination.limit).toBe(size);
      expect(f.pagination.total).toBe(d.pagination.total);
      await verify(p, f);
    }
  }));
/**
 * Test ID: REP-10
 * Role: Admin
 * Module: Reports
 * Objective: Verify REP-10 - Positive and zero count drill-down controls using the explicit actions and assertions in this test.
 * Steps: Follow the REP-10 - Positive and zero count drill-down controls flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - REP-10 - Positive and zero count drill-down controls", async ({
  page: p,
}) =>
  safe(p, async () => {
    const d = await open(p);
    for (let i = 0; i < d.items.length; i++) {
      const a = d.items[i];
      for (let j = 0; j < keys.length; j++) {
        const cell = rows(p)
          .nth(i)
          .getByRole("cell")
          .nth(j + 3);
        if (a.counts[keys[j]] > 0)
          await expect(
            cell.getByRole("button", {
              name: String(a.counts[keys[j]]),
              exact: true,
            }),
          ).toBeEnabled();
        else await expect(cell.getByRole("button")).toHaveCount(0);
      }
    }
    const a = d.items[0];
    const j = keys.findIndex((k) => a.counts[k] > 0);
    expect(j).toBeGreaterThanOrEqual(0);
    const before = await p.locator("body").ariaSnapshot();
    const seen: string[] = [];
    p.on("response", (r) => {
      if (new URL(r.url()).pathname.startsWith("/api/proxy/"))
        seen.push(`${r.status()} ${new URL(r.url()).pathname}`);
    });
    await rows(p)
      .first()
      .getByRole("cell")
      .nth(j + 3)
      .getByRole("button")
      .click();
    await expect
      .poll(async () => await p.locator("body").ariaSnapshot(), {
        timeout: 10000,
      })
      .not.toBe(before);
    console.log(
      "DRILLDOWN URL:",
      p.url(),
      "API:",
      seen,
      "SCREEN:",
      (await p.locator("body").ariaSnapshot()).slice(0, 16000),
    );
  }));
