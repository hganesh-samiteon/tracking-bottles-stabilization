import { test, expect, type Page } from "@playwright/test";
import { openAssetList } from "../../helpers/asset-list-filter.helper";
import { protectAssetEditRequests } from "../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(120000);
const endpoint = "/api/proxy/customers";
type Address = {
  street: string | null;
  street2: string | null;
  city: string | null;
  zip: string | null;
  stateName: string | null;
  countryName: string | null;
};
type ChildAddress = Address & {
  id: number;
  name: string | null;
  type: string;
  email: string | null;
  phone: string | null;
  mobile: string | null;
};
type Customer = {
  externalId: number;
  displayName: string;
  companyType: string;
  email: string | null;
  website: string | null;
  externalCreatedAt: string;
  childAddresses: ChildAddress[];
  childAddressCount: number;
  id: number;
  name: string;
  isCompany: boolean;
  primaryContactName: string | null;
  primaryContactPhone: string | null;
  phone: string | null;
  mobile: string | null;
  address: Address | null;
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
    .filter({ hasNot: p.getByText(/No Data Available|No vendors found/i) });
const search = (p: Page) => main(p).getByPlaceholder(/Search by name/i);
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
        u.searchParams.get("partnerTypeVendor") === "true" &&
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
    "VENDOR API:",
    new URL(r.url()).search,
    JSON.stringify(data.pagination),
    JSON.stringify(data.displayCounts),
  );
  return data;
}
async function count(p: Page) {
  const m = (await main(p).ariaSnapshot()).match(
    /Results\s+([\d,]+)\s+vendors?/i,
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
      table(p).getByText(/No Data Available|No vendors found/i),
    ).toBeVisible();
    return;
  }
  await expect(rows(p)).toHaveCount(d.customers.length);
  const expected = d.customers.map((c) => [
    c.displayName || c.name,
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
    () => side.getByRole("button", { name: "Vendors", exact: true }).click(),
    (q) => q.get("page") === "1" && q.get("limit") === "20",
  );
  await expect(search(p)).toBeVisible();
  await validate(p, d);
  return d;
}

async function detail(p: Page, kind: "individual" | "company") {
  const d = await open(p);
  const listed = d.customers.find((c) =>
    kind === "individual"
      ? !c.isCompany
      : c.isCompany &&
        c.childAddressCount > 0 &&
        !!c.address?.street &&
        !!c.email &&
        !/[;,]/.test(c.email) &&
        !!c.phone,
  );
  if (!listed)
    throw new Error(`Required ${kind} fixture not available on first page`);
  const row = rows(p).filter({
    has: p.getByRole("cell", {
      name: listed.displayName || listed.name,
      exact: true,
    }),
  });
  await expect(row).toHaveCount(1);
  const pending = p.waitForResponse(
    (r) => {
      const u = new URL(r.url());
      return (
        r.request().method() === "GET" &&
        u.origin === new URL(p.url()).origin &&
        u.pathname === `${endpoint}/${listed.id}`
      );
    },
    { timeout: 20000 },
  );
  const [r] = await Promise.all([
    pending,
    row
      .getByRole("cell", {
        name: listed.displayName || listed.name,
        exact: true,
      })
      .click(),
  ]);
  expect(r.status()).toBe(200);
  const body = await r.json();
  expect(body.success).toBe(true);
  const c = body.data as Customer;
  const m = main(p);
  await expect(
    m.getByRole("heading", { name: c.name, exact: true }),
  ).toBeVisible();
  await expect(m.getByText("Vendor Info", { exact: true })).toBeVisible();
  expect(c.id).toBe(listed.id);
  console.log("DETAIL:", c.id, kind, "child addresses:", c.childAddressCount);
  return { c, listed, m, d };
}
async function field(p: Page, label: string, value: string | null) {
  const l = main(p).getByText(label, { exact: true }).filter({ visible: true });
  await expect(l).toHaveCount(1);
  await expect(
    l.locator("..").getByText(value || "—", { exact: true }),
  ).toBeVisible();
}
async function identity(p: Page, c: Customer, listed: Customer) {
  expect(c).toMatchObject(listed);
  await field(p, "Vendor Name", c.name);
  await field(p, "Display Name", c.displayName);
  await field(p, "Type", c.isCompany ? "Company" : "Individual");
  const date = await p.evaluate(
    (v) =>
      new Date(v)
        .toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })
        .replace(/,/g, ""),
    c.externalCreatedAt,
  );
  await field(p, "Created", date);
}
async function contact(p: Page, c: Customer) {
  await expect(main(p).getByText("Contact", { exact: true })).toBeVisible();
  for (const [label, value] of [
    ["Email", c.email],
    ["Phone", c.phone],
    ["Mobile", c.mobile],
    ["Website", c.website],
  ] as const)
    await field(p, label, value);
}
async function primary(p: Page, c: Customer) {
  const a = main(p).getByRole("article", {
    name: "Primary Address",
    exact: true,
  });
  await expect(a).toBeVisible();
  for (const value of [
    c.address?.street,
    c.address?.street2,
    c.address?.city,
    c.address?.zip,
    c.address?.stateName,
    c.address?.countryName,
  ])
    if (value) await expect(a).toContainText(value);
}
/**
 * Test ID: VEN-09
 * Role: Admin
 * Module: Vendors
 * Objective: Verify VEN-09 - Vendor Details navigation using the explicit actions and assertions in this test.
 * Steps: Follow the VEN-09 - Vendor Details navigation flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - VEN-09 - Vendor Details navigation", async ({ page: p }) =>
  safe(p, async () => {
    const { c, m } = await detail(p, "individual");
    expect(new URL(p.url()).searchParams.get("customerId")).toBe(String(c.id));
    await expect(
      m.getByRole("button", { name: "Back", exact: true }),
    ).toBeVisible();
    await expect(search(p)).toBeHidden();
  }));
/**
 * Test ID: VEN-10
 * Role: Admin
 * Module: Vendors
 * Objective: Verify VEN-10 - Individual identity and API consistency using the explicit actions and assertions in this test.
 * Steps: Follow the VEN-10 - Individual identity and API consistency flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - VEN-10 - Individual identity and API consistency", async ({
  page: p,
}) =>
  safe(p, async () => {
    const { c, listed } = await detail(p, "individual");
    expect(c.isCompany).toBe(false);
    expect(c.companyType).toBe("PERSON");
    await identity(p, c, listed);
    if (
      !c.childAddressCount &&
      ![
        c.address?.street,
        c.address?.street2,
        c.address?.city,
        c.address?.zip,
        c.address?.stateName,
        c.address?.countryName,
      ].some(Boolean)
    ) {
      await expect(
        main(p).getByText("No Data Available", { exact: true }),
      ).toBeVisible();
      await expect(main(p).getByRole("article")).toHaveCount(0);
    }
  }));
/**
 * Test ID: VEN-11
 * Role: Admin
 * Module: Vendors
 * Objective: Verify VEN-11 - Company identity and API consistency using the explicit actions and assertions in this test.
 * Steps: Follow the VEN-11 - Company identity and API consistency flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - VEN-11 - Company identity and API consistency", async ({
  page: p,
}) =>
  safe(p, async () => {
    const { c, listed } = await detail(p, "company");
    expect(c.isCompany).toBe(true);
    expect(c.companyType).toBe("COMPANY");
    await identity(p, c, listed);
  }));
/**
 * Test ID: VEN-12
 * Role: Admin
 * Module: Vendors
 * Objective: Verify VEN-12 - Contact information and missing values using the explicit actions and assertions in this test.
 * Steps: Follow the VEN-12 - Contact information and missing values flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - VEN-12 - Contact information and missing values", async ({
  page: p,
}) =>
  safe(p, async () => {
    const a = await detail(p, "individual");
    await contact(p, a.c);
    await a.m.getByRole("button", { name: "Back", exact: true }).click();
    await expect(search(p)).toBeVisible();
    // Navigate afresh to avoid relying on cached detail responses.
    const b = await detail(p, "company");
    await contact(p, b.c);
  }));
/**
 * Test ID: VEN-13
 * Role: Admin
 * Module: Vendors
 * Objective: Verify VEN-13 - Primary address consistency using the explicit actions and assertions in this test.
 * Steps: Follow the VEN-13 - Primary address consistency flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - VEN-13 - Primary address consistency", async ({ page: p }) =>
  safe(p, async () => {
    const { c } = await detail(p, "company");
    await primary(p, c);
  }));
/**
 * Test ID: VEN-14
 * Role: Admin
 * Module: Vendors
 * Objective: Verify VEN-14 - Child address and location consistency using the explicit actions and assertions in this test.
 * Steps: Follow the VEN-14 - Child address and location consistency flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - VEN-14 - Child address and location consistency", async ({
  page: p,
}) =>
  safe(p, async () => {
    const { c, m } = await detail(p, "company");
    expect(c.childAddressCount).toBeGreaterThan(0);
    expect(c.childAddresses).toHaveLength(c.childAddressCount);
    expect(new Set(c.childAddresses.map((a) => a.id)).size).toBe(
      c.childAddressCount,
    );
    console.log("ADDRESS SCREEN:", await m.ariaSnapshot());
    const articles = m.getByRole("article").filter({ visible: true });
    await expect(articles).toHaveCount(c.childAddressCount + 1);
    for (const a of c.childAddresses) {
      const matches = articles
        .filter({ hasNot: p.getByText("Primary Address", { exact: true }) })
        .filter({ hasText: a.name || a.street || a.city || "" });
      await expect(matches.first()).toBeVisible();
      if (a.street)
        await expect(
          matches.filter({ hasText: a.street }).first(),
        ).toBeVisible();
    }
  }));
/**
 * Test ID: VEN-15
 * Role: Admin
 * Module: Vendors
 * Objective: Verify VEN-15 - Read-only controls using the explicit actions and assertions in this test.
 * Steps: Follow the VEN-15 - Read-only controls flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - VEN-15 - Read-only controls", async ({ page: p }) =>
  safe(p, async () => {
    const { m } = await detail(p, "individual");
    await expect(
      m.getByRole("button", { name: /^(Edit|Delete|Save|Update|Add)\b/i }),
    ).toHaveCount(0);
    await expect(m.getByRole("textbox").filter({ visible: true })).toHaveCount(
      0,
    );
    await expect(
      m
        .getByRole("navigation")
        .getByRole("button", { name: "Vendor List", exact: true }),
    ).toBeVisible();
  }));
/**
 * Test ID: VEN-16
 * Role: Admin
 * Module: Vendors
 * Objective: Verify VEN-16 - Back navigation and list restoration using the explicit actions and assertions in this test.
 * Steps: Follow the VEN-16 - Back navigation and list restoration flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - VEN-16 - Back navigation and list restoration", async ({
  page: p,
}) =>
  safe(p, async () => {
    const { m, d } = await detail(p, "individual");
    await m.getByRole("button", { name: "Back", exact: true }).click();
    await expect(search(p)).toBeVisible();
    await expect
      .poll(() => new URL(p.url()).searchParams.get("customerId"))
      .toBeNull();
    await validate(p, d);
  }));
