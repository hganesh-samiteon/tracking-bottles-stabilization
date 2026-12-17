import { test, expect, type Page } from "@playwright/test";
import { openAssetList } from "../../helpers/asset-list-filter.helper";
import { protectAssetEditRequests } from "../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(120000);
const endpoint = "/api/proxy/customers";
type Customer = {
  id: number;
  name: string;
  isCompany: boolean;
  primaryContactName: string | null;
  primaryContactPhone: string | null;
  phone: string | null;
  mobile: string | null;
  address: { city: string | null } | null;
};
type Data = {
  customers: Customer[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  lastSyncedAt: string;
  displayCounts: {
    totalCustomers: number;
    companiesCount: number;
    individualsCount: number;
    locationsCount: number;
  };
};
const main = (p: Page) => p.getByRole("main");
const table = (p: Page) => main(p).getByRole("table").filter({ visible: true });
const rows = (p: Page) =>
  table(p)
    .locator("tbody tr")
    .filter({ has: p.getByRole("cell") })
    .filter({ hasNot: p.getByText(/No Data Available|No customers found/i) });
const search = (p: Page) => main(p).getByPlaceholder(/Search by name/i);
const combo = (p: Page) =>
  main(p).getByRole("combobox").filter({ visible: true });
async function safe(p: Page, action: () => Promise<void>) {
  const writes = await protectAssetEditRequests(p);
  try {
    await action();
  } catch (e) {
    console.log("FAILURE SCREEN:", await main(p).ariaSnapshot());
    throw e;
  } finally {
    const unexpected = writes.filter(
      (w) =>
        !(
          w.origin === "https://events.mapbox.com" &&
          w.endpoint === "/events/v2" &&
          w.method === "POST"
        ),
    );
    console.log("UNEXPECTED WRITES:", JSON.stringify(unexpected));
    expect.soft(unexpected).toHaveLength(0);
  }
}
async function capture(
  p: Page,
  action: () => Promise<unknown>,
  predicate: (q: URLSearchParams) => boolean,
): Promise<Data> {
  const pending = p.waitForResponse(
    (r) => {
      const u = new URL(r.url());
      return (
        r.request().method() === "GET" &&
        u.origin === new URL(p.url()).origin &&
        u.pathname === endpoint &&
        u.searchParams.get("partnerTypeVendor") === "false" &&
        predicate(u.searchParams)
      );
    },
    { timeout: 20000 },
  );
  const [r] = await Promise.all([pending, action()]);
  expect(r.status()).toBe(200);
  const body = await r.json();
  expect(body.success).toBe(true);
  const data = body.data as Data;
  console.log(
    "CUSTOMER API:",
    new URL(r.url()).search,
    JSON.stringify(data.pagination),
    JSON.stringify(data.displayCounts),
  );
  return data;
}
async function count(p: Page) {
  const m = (await main(p).ariaSnapshot()).match(
    /Results\s+([\d,]+)\s+customers?/i,
  );
  if (!m) throw new Error("Results counter missing");
  return Number(m[1].replace(/,/g, ""));
}
async function validate(p: Page, d: Data) {
  const { page, limit, total, totalPages } = d.pagination;
  expect(d.customers.length).toBeLessThanOrEqual(limit);
  expect(new Set(d.customers.map((c) => c.id)).size).toBe(d.customers.length);
  expect(totalPages).toBeGreaterThanOrEqual(0);
  if (total > 0) expect(totalPages).toBe(Math.ceil(total / limit));
  await expect.poll(() => count(p), { timeout: 10000 }).toBe(total);
  if (!d.customers.length) {
    await expect(rows(p)).toHaveCount(0);
    await expect(
      table(p).getByText(/No Data Available|No customers found/i),
    ).toBeVisible();
    return;
  }
  await expect(rows(p)).toHaveCount(d.customers.length);
  const expected = d.customers.map((c) => [
    c.name,
    c.address?.city || "—",
    c.primaryContactName || "—",
    c.phone || c.mobile || "—",
    c.isCompany ? "Company" : "Individual",
  ]);
  await expect
    .poll(
      async () =>
        await rows(p).evaluateAll((rs) =>
          rs.map((r) =>
            Array.from(r.querySelectorAll("td")).map((c) =>
              (c.textContent || "").trim(),
            ),
          ),
        ),
      { timeout: 10000 },
    )
    .toEqual(expected);
  const start = (page - 1) * limit + 1,
    end = start + d.customers.length - 1;
  await expect
    .poll(async () => (await main(p).ariaSnapshot()).replace(/,/g, ""), {
      timeout: 10000,
    })
    .toContain(`${start}–${end} of ${total}`);
}
async function open(p: Page) {
  await openAssetList(p);
  const side = p.getByRole("complementary");
  const d = await capture(
    p,
    () => side.getByRole("button", { name: "Customers", exact: true }).click(),
    (q) => q.get("page") === "1" && q.get("limit") === "20",
  );
  await expect(search(p)).toBeVisible();
  await validate(p, d);
  return d;
}
async function query(p: Page, value: string) {
  const d = await capture(
    p,
    () => search(p).fill(value),
    (q) => q.get("page") === "1" && (q.get("search") || "") === value,
  );
  await validate(p, d);
  return d;
}
async function go(p: Page, n: number) {
  const d = await capture(
    p,
    () =>
      main(p)
        .getByRole("button", { name: String(n), exact: true })
        .click(),
    (q) => q.get("page") === String(n),
  );
  await validate(p, d);
  return d;
}
async function size(p: Page, n: number) {
  await combo(p).click();
  const opt = p.getByRole("option", { name: String(n), exact: true });
  await expect(opt).toBeVisible();
  const d = await capture(
    p,
    () => opt.click(),
    (q) => q.get("page") === "1" && q.get("limit") === String(n),
  );
  await validate(p, d);
  return d;
}

/**
 * Test ID: CUS-01
 * Role: Admin
 * Module: Customers
 * Objective: Verify CUS-01 - Customer List navigation using the explicit actions and assertions in this test.
 * Steps: Follow the CUS-01 - Customer List navigation flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - CUS-01 - Customer List navigation", async ({ page: p }) =>
  safe(p, async () => {
    await open(p);
    expect(new URL(p.url()).searchParams.get("view")).toBe("Customer List");
    await expect(
      p
        .getByRole("complementary")
        .getByRole("button", { name: "Customer List", exact: true }),
    ).toBeVisible();
  }));
/**
 * Test ID: CUS-02
 * Role: Admin
 * Module: Customers
 * Objective: Verify CUS-02 - Headers and controls using the explicit actions and assertions in this test.
 * Steps: Follow the CUS-02 - Headers and controls flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - CUS-02 - Headers and controls", async ({ page: p }) =>
  safe(p, async () => {
    await open(p);
    await expect(table(p).getByRole("columnheader")).toHaveText([
      "Customer Name",
      "City",
      "Contact Person",
      "Phone",
      "Type",
    ]);
    for (const name of ["Export", "Sync"])
      await expect(
        main(p).getByRole("button", { name, exact: true }),
      ).toBeEnabled();
    await expect(combo(p)).toBeEnabled();
  }));
/**
 * Test ID: CUS-03
 * Role: Admin
 * Module: Customers
 * Objective: Verify CUS-03 - API and UI consistency using the explicit actions and assertions in this test.
 * Steps: Follow the CUS-03 - API and UI consistency flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - CUS-03 - API and UI consistency", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    expect(d.customers.length).toBeGreaterThan(0);
    await validate(p, d);
  }));
/**
 * Test ID: CUS-04
 * Role: Admin
 * Module: Customers
 * Objective: Verify CUS-04 - Summary counts and sync date using the explicit actions and assertions in this test.
 * Steps: Follow the CUS-04 - Summary counts and sync date flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - CUS-04 - Summary counts and sync date", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    const c = d.displayCounts;
    expect(c.totalCustomers).toBe(d.pagination.total);
    expect(c.companiesCount + c.individualsCount).toBe(c.totalCustomers);
    const snap = (await main(p).ariaSnapshot()).replace(/,/g, "");
    for (const [label, value] of [
      ["Total Customers", c.totalCustomers],
      ["Companies", c.companiesCount],
      ["Individuals", c.individualsCount],
      ["Locations", c.locationsCount],
    ] as const)
      expect(snap).toMatch(new RegExp(`${label}\\s+${value}\\b`));
    const date = await p.evaluate(
      (v) =>
        new Date(v)
          .toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })
          .replace(/,/g, ""),
      d.lastSyncedAt,
    );
    expect(snap).toContain(`Last Synced At: ${date}`);
  }));
/**
 * Test ID: CUS-05
 * Role: Admin
 * Module: Customers
 * Objective: Verify CUS-05 - Customer name search using the explicit actions and assertions in this test.
 * Steps: Follow the CUS-05 - Customer name search flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - CUS-05 - Customer name search", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    const c = d.customers[0];
    expect(c).toBeTruthy();
    const found = await query(p, c.name);
    expect(found.customers.some((x) => x.id === c.id)).toBe(true);
    expect(
      found.customers.every((x) =>
        x.name.toLowerCase().includes(c.name.toLowerCase()),
      ),
    ).toBe(true);
  }));
/**
 * Test ID: CUS-06
 * Role: Admin
 * Module: Customers
 * Objective: Verify CUS-06 - Invalid search using the explicit actions and assertions in this test.
 * Steps: Follow the CUS-06 - Invalid search flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - CUS-06 - Invalid search", async ({ page: p }) =>
  safe(p, async () => {
    await open(p);
    const d = await query(p, `NO-CUSTOMER-${Date.now()}`);
    expect(d.pagination.total).toBe(0);
    expect(d.customers).toHaveLength(0);
  }));
/**
 * Test ID: CUS-07
 * Role: Admin
 * Module: Customers
 * Objective: Verify CUS-07 - Search reset using the explicit actions and assertions in this test.
 * Steps: Follow the CUS-07 - Search reset flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - CUS-07 - Search reset", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    await query(p, `NO-CUSTOMER-${Date.now()}`);
    const restored = await query(p, "");
    expect(restored.pagination.total).toBe(d.pagination.total);
    expect(restored.customers.map((c) => c.id)).toEqual(
      d.customers.map((c) => c.id),
    );
  }));
/**
 * Test ID: CUS-08
 * Role: Admin
 * Module: Customers
 * Objective: Verify CUS-08 - Next page and return using the explicit actions and assertions in this test.
 * Steps: Follow the CUS-08 - Next page and return flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - CUS-08 - Next page and return", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    expect(d.pagination.totalPages).toBeGreaterThan(1);
    const next = await go(p, 2);
    expect(next.pagination.page).toBe(2);
    expect(
      next.customers.some((c) => d.customers.some((x) => x.id === c.id)),
    ).toBe(false);
    const restored = await go(p, 1);
    expect(restored.customers.map((c) => c.id)).toEqual(
      d.customers.map((c) => c.id),
    );
  }));
/**
 * Test ID: CUS-09
 * Role: Admin
 * Module: Customers
 * Objective: Verify CUS-09 - Last page boundaries using the explicit actions and assertions in this test.
 * Steps: Follow the CUS-09 - Last page boundaries flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - CUS-09 - Last page boundaries", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    const last = await go(p, d.pagination.totalPages);
    expect(last.customers.length).toBe(
      last.pagination.total -
        (last.pagination.page - 1) * last.pagination.limit,
    );
    const arrows = main(p)
      .getByRole("button")
      .filter({ has: p.locator("svg.lucide-chevron-right") });
    await expect(arrows).toHaveCount(2);
    for (const b of await arrows.all()) await expect(b).toBeDisabled();
    const first = main(p)
      .getByRole("button")
      .filter({ has: p.locator("svg.lucide-chevron-left") })
      .first();
    const restored = await capture(
      p,
      () => first.click(),
      (q) => q.get("page") === "1",
    );
    await validate(p, restored);
  }));
/**
 * Test ID: CUS-10
 * Role: Admin
 * Module: Customers
 * Objective: Verify CUS-10 - Page size options and reset using the explicit actions and assertions in this test.
 * Steps: Follow the CUS-10 - Page size options and reset flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - CUS-10 - Page size options and reset", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    await combo(p).click();
    const opts = p.getByRole("option").filter({ visible: true });
    await expect(opts).toHaveCount(4);
    await expect(opts).toHaveText(["10", "20", "50", "100"]);
    await p.keyboard.press("Escape");
    await expect(opts).toHaveCount(0);
    for (const n of [10, 50, 100, 20]) {
      const changed = await size(p, n);
      expect(changed.pagination.limit).toBe(n);
      expect(changed.pagination.total).toBe(d.pagination.total);
      expect(changed.customers.length).toBe(Math.min(n, d.pagination.total));
    }
  }));
