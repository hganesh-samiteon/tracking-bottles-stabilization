import { test, expect, type Page, type Locator } from "@playwright/test";
import { openAssetList } from "../../helpers/asset-list-filter.helper";
test.use({ serviceWorkers: "block" });
const endpoint = "/api/proxy/reports/customer-delivery";
type Item = {
  customerId: number;
  vendor: string;
  branchName: string | null;
  branchId: number | null;
  orders: number;
  withVendor: number;
  deliveredAssets: number;
  returnedAssets: number;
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
    .filter({ has: p.locator("td:nth-child(5)") });
const combo = (p: Page, i: number) => main(p).getByRole("combobox").nth(i);
const search = (p: Page) => main(p).getByRole("textbox");
const tabs = ["Delivery Reports", "Lost Reports", "Damage Reports"];
const keys = [
  "orders",
  "withVendor",
  "deliveredAssets",
  "returnedAssets",
] as const;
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
        u.searchParams.get("partnerTypeVendor") === "true" &&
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
    "VENDOR REPORT:",
    new URL(r.url()).search,
    JSON.stringify(d.pagination),
    JSON.stringify(d.filters),
  );
  return d;
}
async function verify(p: Page, d: Report, branch?: string) {
  await expect(rows(p)).toHaveCount(d.items.length);
  await expect(main(p)).toContainText(
    new RegExp(`Results\\s*${d.pagination.total}\\s*rows?`),
  );
  for (let i = 0; i < d.items.length; i++) {
    const a = d.items[i];
    await expect(rows(p).nth(i).getByRole("cell")).toHaveText([
      a.vendor,
      ...(branch ? [a.branchName ?? branch] : []),
      ...keys.map((k) => String(a[k])),
    ]);
  }
}
async function open(p: Page) {
  await openAssetList(p);
  const s = p.getByRole("complementary");
  await s.getByRole("button", { name: "Reports", exact: true }).click();
  const b = s.getByRole("button", { name: "Vendor Reports", exact: true });
  await expect(b).toBeVisible();
  const d = await capture(p, () => b.click());
  await expect(main(p).getByRole("tab", { name: tabs[0] })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await verify(p, d);
  return d;
}
async function select(p: Page, c: Locator, label: string) {
  await c.click();
  const o = p.getByRole("option", { name: label, exact: true });
  await expect(o).toBeVisible();
  await o.click();
}
/**
 * Test ID: REP-17
 * Role: Admin
 * Module: Reports
 * Objective: Verify REP-17 - Vendor report navigation and defaults using the explicit actions and assertions in this test.
 * Steps: Follow the REP-17 - Vendor report navigation and defaults flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - REP-17 - Vendor report navigation and defaults", async ({
  page: p,
}) =>
  safe(p, async () => {
    await open(p);
    expect(new URL(p.url()).searchParams.get("view")).toBe("Vendor Reports");
    await expect(search(p)).toBeVisible();
    await expect(main(p).getByRole("tab")).toHaveText(tabs);
    await expect(combo(p, 0)).toContainText("All Time");
    await expect(combo(p, 1)).toContainText("All Branches");
    await expect(
      main(p).getByRole("button", { name: "Export", exact: true }),
    ).toBeDisabled();
  }));
/**
 * Test ID: REP-18
 * Role: Admin
 * Module: Reports
 * Objective: Verify REP-18 - Delivery API and UI mapping using the explicit actions and assertions in this test.
 * Steps: Follow the REP-18 - Delivery API and UI mapping flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - REP-18 - Delivery API and UI mapping", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    await expect(table(p).getByRole("columnheader")).toHaveText([
      "Vendor",
      "Orders",
      "With Vendor",
      "Delivered Assets",
      "Returned Assets",
    ]);
    expect(d.items.length).toBeGreaterThan(0);
    for (const a of d.items) {
      expect(a.vendor).toBeTruthy();
      for (const k of keys) {
        expect(Number.isInteger(a[k])).toBe(true);
        expect(a[k]).toBeGreaterThanOrEqual(0);
      }
    }
  }));
/**
 * Test ID: REP-19
 * Role: Admin
 * Module: Reports
 * Objective: Verify REP-19 - Vendor search, branch filter and restoration using the explicit actions and assertions in this test.
 * Steps: Follow the REP-19 - Vendor search, branch filter and restoration flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - REP-19 - Vendor search, branch filter and restoration", async ({
  page: p,
}) =>
  safe(p, async () => {
    const d = await open(p);
    expect(d.items.length).toBeGreaterThan(0);
    const a = d.items[0];
    const f = await capture(
      p,
      () => search(p).fill(a.vendor),
      (u) => u.searchParams.get("search") === a.vendor,
    );
    expect(f.items.length).toBeGreaterThan(0);
    expect(
      f.items.every((x) =>
        x.vendor.toLowerCase().includes(a.vendor.toLowerCase()),
      ),
    ).toBe(true);
    await verify(p, f);
    const q = `NO-VENDOR-${Date.now()}`;
    const empty = await capture(
      p,
      () => search(p).fill(q),
      (u) => u.searchParams.get("search") === q,
    );
    expect(empty.pagination.total).toBe(0);
    await verify(p, empty);
    await search(p).fill("");
    await expect(search(p)).toHaveValue("");
    await verify(p, d);
    const filtered = await capture(
      p,
      () => select(p, combo(p, 1), "Midland"),
      (u) => u.searchParams.get("branchId") === "6",
    );
    expect(String(filtered.filters.branchId)).toBe("6");
    expect(filtered.filters.summaryScope).toBe("branch");
    expect(filtered.items.length).toBeGreaterThan(0);
    expect(
      filtered.items.every(
        (x) => x.branchName === "Midland" && x.branchId === 6,
      ),
    ).toBe(true);
    await expect(table(p).getByRole("columnheader")).toHaveText([
      "Vendor",
      "Branch",
      "Orders",
      "With Vendor",
      "Delivered Assets",
      "Returned Assets",
    ]);
    await verify(p, filtered, "Midland");
    await select(p, combo(p, 1), "All Branches");
    await verify(p, d);
  }));
/**
 * Test ID: REP-20
 * Role: Admin
 * Module: Reports
 * Objective: Verify REP-20 - Lost and damage tabs using the explicit actions and assertions in this test.
 * Steps: Follow the REP-20 - Lost and damage tabs flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - REP-20 - Lost and damage tabs", async ({ page: p }) =>
  safe(p, async () => {
    await open(p);
    for (const name of tabs.slice(1)) {
      const tab = main(p).getByRole("tab", { name, exact: true });
      const pending = p.waitForResponse(
        (r) => {
          const u = new URL(r.url());
          return (
            r.request().method() === "GET" &&
            u.origin === new URL(p.url()).origin &&
            u.pathname.startsWith("/api/proxy/reports/") &&
            !u.pathname.includes("/dashboard/")
          );
        },
        { timeout: 20000 },
      );
      const [r] = await Promise.all([pending, tab.click()]);
      expect(r.status()).toBe(200);
      const b = await r.json();
      expect(b.success).toBe(true);
      await expect(tab).toHaveAttribute("aria-selected", "true");
      await expect(table(p)).toBeVisible();
      await expect(table(p).getByRole("columnheader").first()).toBeVisible();
      await expect(table(p).getByText(/^Loading[.…]*$/i)).toHaveCount(0);
      console.log(
        "TAB:",
        name,
        "API:",
        new URL(r.url()).pathname,
        "DATA KEYS:",
        Object.keys(b.data ?? {}),
        "HEADERS:",
        await table(p).getByRole("columnheader").allTextContents(),
        "PAGINATION:",
        b.data?.pagination,
      );
      expect(Array.isArray(b.data?.items)).toBe(true);
      expect(b.data?.pagination).toBeTruthy();
      if (Array.isArray(b.data?.items) && b.data?.pagination) {
        const total = b.data.pagination.total;
        await expect(
          table(p)
            .locator("tbody tr")
            .filter({ has: p.locator("td:nth-child(2)") }),
        ).toHaveCount(b.data.items.length);
        await expect(main(p)).toContainText(
          new RegExp(
            `(?:Results\\s*)?${total}\\s*(?:rows?|vendors?|customers?|assets?|records?)`,
            "i",
          ),
        );
      }
    }
    await main(p).getByRole("tab", { name: tabs[0], exact: true }).click();
    await expect(main(p).getByRole("tab", { name: tabs[0] })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(table(p).getByRole("columnheader")).toHaveText([
      "Vendor",
      "Orders",
      "With Vendor",
      "Delivered Assets",
      "Returned Assets",
    ]);
  }));
