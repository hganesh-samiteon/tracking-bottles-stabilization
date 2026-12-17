import { test, expect, type Page } from "@playwright/test";
import { openAssetList } from "../../helpers/asset-list-filter.helper";
import { protectAssetEditRequests } from "../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(90000);
const endpoint = "/api/proxy/products";
type Product = {
  id: number;
  externalId: number;
  name: string;
  skuCode: string;
  bottlingSkuCode: string | null;
  productCode: string | null;
  listPrice: string;
  standardPrice: string;
  category: { name: string } | null;
  assetType: { id: number; name: string } | null;
  assetTypeId: number | null;
  uom: { code: string } | null;
  inventory: { qtyAvailable: string; virtualAvailable: string };
};
type Data = {
  products: Product[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  lastSyncedAt: string;
  displayCounts: {
    totalProducts: number;
    catalogsCount: number;
    inStockCount: number;
    outOfStockCount: number;
  };
};
const main = (p: Page) => p.getByRole("main");
const table = (p: Page) => main(p).getByRole("table").filter({ visible: true });
const rows = (p: Page) =>
  table(p)
    .locator("tbody tr")
    .filter({ hasNotText: /No Data Available|No products found/i });
const search = (p: Page) => main(p).getByRole("searchbox");
const combo = (p: Page) =>
  main(p).getByRole("combobox").filter({ visible: true });
async function capture(
  p: Page,
  limit: number,
  action: () => Promise<unknown>,
): Promise<Data> {
  const [r] = await Promise.all([
    p.waitForResponse(
      (r) => {
        const u = new URL(r.url());
        return (
          u.origin === new URL(p.url()).origin &&
          u.pathname === endpoint &&
          r.request().method() === "GET" &&
          u.searchParams.get("limit") === String(limit) &&
          u.searchParams.get("page") === "1"
        );
      },
      { timeout: 20000 },
    ),
    action(),
  ]);
  expect(r.status()).toBe(200);
  const body = await r.json();
  expect(body.success).toBe(true);
  console.log("PRODUCT API:", r.url(), JSON.stringify(body.data));
  return body.data as Data;
}
async function safe(p: Page, action: () => Promise<void>) {
  const writes = await protectAssetEditRequests(p);
  const listener = (r: import("@playwright/test").Response) => {
    if (new URL(r.url()).pathname === endpoint)
      console.log("PRODUCT RESPONSE:", r.status(), r.url());
  };
  p.on("response", listener);
  try {
    await action();
  } catch (e) {
    console.log("FAILURE SCREEN:", await main(p).ariaSnapshot());
    throw e;
  } finally {
    p.off("response", listener);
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
async function open(p: Page) {
  await openAssetList(p);
  const d = await capture(p, 20, () =>
    p
      .getByRole("complementary")
      .getByRole("button", { name: "Products", exact: true })
      .click(),
  );
  await expect(search(p)).toBeVisible();
  await expect(table(p)).toBeVisible();
  await expect(rows(p)).toHaveCount(d.products.length);
  expect(d.products.length, "Product fixture required").toBeGreaterThan(0);
  return d;
}
function expectedRows(products: Product[]) {
  return products.map((x) => [
    x.name,
    x.skuCode,
    x.category?.name ?? "—",
    x.assetType?.name ?? "—",
    x.uom?.code ?? "—",
  ]);
}
async function actualRows(p: Page) {
  return rows(p).evaluateAll((rs) =>
    rs.map((r) =>
      Array.from(r.querySelectorAll("td")).map((c) =>
        (c.textContent ?? "").trim(),
      ),
    ),
  );
}
async function verifyRows(p: Page, products: Product[]) {
  await expect
    .poll(async () =>
      (await actualRows(p)).map((x) => JSON.stringify(x)).sort(),
    )
    .toEqual(
      expectedRows(products)
        .map((x) => JSON.stringify(x))
        .sort(),
    );
}
async function count(p: Page) {
  const s = await main(p).ariaSnapshot();
  const m = s.match(/Results\s+(\d+)\s+products?/i);
  if (!m) throw new Error("Product result count missing: " + s);
  return Number(m[1]);
}
async function find(p: Page, q: string, expected: Product[]) {
  await search(p).fill(q);
  await expect(search(p)).toHaveValue(q);
  await verifyRows(p, expected);
  if (!expected.length)
    await expect(
      table(p).getByText(/No Data Available|No products found/i),
    ).toBeVisible();
}
function matches(d: Data, q: string) {
  return d.products.filter((x) =>
    [x.name, x.skuCode, x.category?.name ?? ""].some((v) =>
      v.toLowerCase().includes(q.toLowerCase()),
    ),
  );
}
async function completeCatalog(p: Page) {
  const d = await open(p);
  expect(d.pagination.total, "Search fixture must fit on first page").toBe(
    d.products.length,
  );
  return d;
}
async function chooseSize(p: Page, n: number) {
  await combo(p).click();
  const option = p.getByRole("option", { name: String(n), exact: true });
  await expect(option).toBeVisible();
  return capture(p, n, () => option.click());
}
async function dateText(p: Page, date: string) {
  expect(Number.isFinite(Date.parse(date))).toBe(true);
  return p.evaluate(
    (v) =>
      new Date(v)
        .toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })
        .replace(/,/g, ""),
    date,
  );
}

/**
 * Test ID: PRD-01
 * Role: Admin
 * Module: Products
 * Objective: Verify PRD-01 - Product List navigation using the explicit actions and assertions in this test.
 * Steps: Follow the PRD-01 - Product List navigation flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - PRD-01 - Product List navigation", async ({ page: p }) =>
  safe(p, async () => {
    await open(p);
    expect(new URL(p.url()).searchParams.get("view")).toBe("Product List");
    expect(new URL(p.url()).searchParams.get("section")).toBe("Products");
  }));
/**
 * Test ID: PRD-02
 * Role: Admin
 * Module: Products
 * Objective: Verify PRD-02 - Table headers and controls using the explicit actions and assertions in this test.
 * Steps: Follow the PRD-02 - Table headers and controls flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - PRD-02 - Table headers and controls", async ({ page: p }) =>
  safe(p, async () => {
    await open(p);
    await expect(table(p).getByRole("columnheader")).toHaveText([
      "Product Name",
      "SKU Code",
      "Category",
      "Type",
      "UOM",
    ]);
    await expect(search(p)).toHaveAttribute(
      "placeholder",
      /Search by name, SKU or category/,
    );
    await expect(combo(p)).toBeVisible();
  }));
/**
 * Test ID: PRD-03
 * Role: Admin
 * Module: Products
 * Objective: Verify PRD-03 - API and UI row consistency using the explicit actions and assertions in this test.
 * Steps: Follow the PRD-03 - API and UI row consistency flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - PRD-03 - API and UI row consistency", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    await verifyRows(p, d.products);
    expect(new Set(d.products.map((x) => x.id)).size).toBe(d.products.length);
  }));
/**
 * Test ID: PRD-04
 * Role: Admin
 * Module: Products
 * Objective: Verify PRD-04 - Result count and pagination metadata using the explicit actions and assertions in this test.
 * Steps: Follow the PRD-04 - Result count and pagination metadata flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - PRD-04 - Result count and pagination metadata", async ({
  page: p,
}) =>
  safe(p, async () => {
    const d = await open(p);
    expect(d.pagination.page).toBe(1);
    expect(d.pagination.limit).toBe(20);
    expect(d.pagination.totalPages).toBe(Math.ceil(d.pagination.total / 20));
    await expect.poll(() => count(p)).toBe(d.pagination.total);
  }));
/**
 * Test ID: PRD-05
 * Role: Admin
 * Module: Products
 * Objective: Verify PRD-05 - Product name search using the explicit actions and assertions in this test.
 * Steps: Follow the PRD-05 - Product name search flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - PRD-05 - Product name search", async ({ page: p }) =>
  safe(p, async () => {
    const d = await completeCatalog(p);
    const q = d.products[0].name;
    await find(p, q, matches(d, q));
  }));
/**
 * Test ID: PRD-06
 * Role: Admin
 * Module: Products
 * Objective: Verify PRD-06 - SKU search using the explicit actions and assertions in this test.
 * Steps: Follow the PRD-06 - SKU search flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - PRD-06 - SKU search", async ({ page: p }) =>
  safe(p, async () => {
    const d = await completeCatalog(p);
    const q = d.products[0].skuCode;
    expect(q).toBeTruthy();
    await find(p, q, matches(d, q));
  }));
/**
 * Test ID: PRD-07
 * Role: Admin
 * Module: Products
 * Objective: Verify PRD-07 - Invalid search and result count using the explicit actions and assertions in this test.
 * Steps: Follow the PRD-07 - Invalid search and result count flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - PRD-07 - Invalid search and result count", async ({ page: p }) =>
  safe(p, async () => {
    await completeCatalog(p);
    await find(p, `NO-PRODUCT-${Date.now()}`, []);
    console.log("INVALID SEARCH COUNT:", await count(p));
    await expect
      .poll(() => count(p), {
        message: "Search count must reflect zero matching products",
      })
      .toBe(0);
  }));
/**
 * Test ID: PRD-08
 * Role: Admin
 * Module: Products
 * Objective: Verify PRD-08 - Search reset using the explicit actions and assertions in this test.
 * Steps: Follow the PRD-08 - Search reset flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - PRD-08 - Search reset", async ({ page: p }) =>
  safe(p, async () => {
    const d = await completeCatalog(p);
    await find(p, `NO-PRODUCT-${Date.now()}`, []);
    await find(p, "", d.products);
    await expect.poll(() => count(p)).toBe(d.pagination.total);
  }));
/**
 * Test ID: PRD-09
 * Role: Admin
 * Module: Products
 * Objective: Verify PRD-09 - Category search using the explicit actions and assertions in this test.
 * Steps: Follow the PRD-09 - Category search flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - PRD-09 - Category search", async ({ page: p }) =>
  safe(p, async () => {
    const d = await completeCatalog(p);
    const q = d.products[0].category?.name;
    expect(q).toBeTruthy();
    await find(p, q!, matches(d, q!));
  }));
/**
 * Test ID: PRD-10
 * Role: Admin
 * Module: Products
 * Objective: Verify PRD-10 - Pagination boundaries using the explicit actions and assertions in this test.
 * Steps: Follow the PRD-10 - Pagination boundaries flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - PRD-10 - Pagination boundaries", async ({ page: p }) =>
  safe(p, async () => {
    const d = await completeCatalog(p);
    await expect(combo(p)).toContainText("20");
    await expect(
      main(p).getByRole("button", { name: "1", exact: true }),
    ).toBeVisible();
    const buttons = main(p)
      .locator("button")
      .filter({
        has: p.locator("svg.lucide-chevron-left, svg.lucide-chevron-right"),
      });
    await expect(buttons).toHaveCount(4);
    for (const b of await buttons.all()) await expect(b).toBeDisabled();
    expect(await main(p).ariaSnapshot()).toMatch(
      new RegExp(
        `1\\s*[–—-]\\s*${d.pagination.total}\\s+of\\s+${d.pagination.total}`,
      ),
    );
  }));
/**
 * Test ID: PRD-11
 * Role: Admin
 * Module: Products
 * Objective: Verify PRD-11 - Page size options using the explicit actions and assertions in this test.
 * Steps: Follow the PRD-11 - Page size options flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - PRD-11 - Page size options", async ({ page: p }) =>
  safe(p, async () => {
    await open(p);
    await combo(p).click();
    await expect(
      p.getByRole("option", { name: "100", exact: true }),
    ).toBeVisible();
    await expect(p.getByRole("option").filter({ visible: true })).toHaveText([
      "10",
      "20",
      "50",
      "100",
    ]);
    await p.keyboard.press("Escape");
  }));
/**
 * Test ID: PRD-12
 * Role: Admin
 * Module: Products
 * Objective: Verify PRD-12 - Page size changes and reset using the explicit actions and assertions in this test.
 * Steps: Follow the PRD-12 - Page size changes and reset flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - PRD-12 - Page size changes and reset", async ({ page: p }) =>
  safe(p, async () => {
    const initial = await completeCatalog(p);
    for (const n of [10, 50, 100, 20]) {
      const d = await chooseSize(p, n);
      expect(d.pagination.limit).toBe(n);
      expect(d.pagination.total).toBe(initial.pagination.total);
      await verifyRows(p, d.products);
      await expect(combo(p)).toContainText(String(n));
    }
  }));
/**
 * Test ID: PRD-13
 * Role: Admin
 * Module: Products
 * Objective: Verify PRD-13 - Last synchronization date using the explicit actions and assertions in this test.
 * Steps: Follow the PRD-13 - Last synchronization date flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - PRD-13 - Last synchronization date", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    const date = await dateText(p, d.lastSyncedAt);
    await expect
      .poll(() => main(p).ariaSnapshot())
      .toContain(`Last Synced At: ${date}`);
  }));
/**
 * Test ID: PRD-14
 * Role: Admin
 * Module: Products
 * Objective: Verify PRD-14 - Product identity and mapping API using the explicit actions and assertions in this test.
 * Steps: Follow the PRD-14 - Product identity and mapping API flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - PRD-14 - Product identity and mapping API", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    for (const x of d.products) {
      expect(x.id).toBeGreaterThan(0);
      expect(x.externalId).toBeGreaterThan(0);
      expect(x.name.trim()).not.toBe("");
      expect(x.skuCode.trim()).not.toBe("");
      expect(x.assetType?.id ?? null).toBe(x.assetTypeId);
    }
  }));
/**
 * Test ID: PRD-15
 * Role: Admin
 * Module: Products
 * Objective: Verify PRD-15 - Pricing and inventory API numeric fields using the explicit actions and assertions in this test.
 * Steps: Follow the PRD-15 - Pricing and inventory API numeric fields flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - PRD-15 - Pricing and inventory API numeric fields", async ({
  page: p,
}) =>
  safe(p, async () => {
    const d = await open(p);
    for (const x of d.products) {
      for (const v of [
        x.listPrice,
        x.standardPrice,
        x.inventory.qtyAvailable,
        x.inventory.virtualAvailable,
      ]) {
        expect(typeof v).toBe("string");
        expect(v.trim()).not.toBe("");
        expect(Number.isFinite(Number(v))).toBe(true);
      }
    }
  }));
/**
 * Test ID: PRD-16
 * Role: Admin
 * Module: Products
 * Objective: Verify PRD-16 - Inventory summary API consistency using the explicit actions and assertions in this test.
 * Steps: Follow the PRD-16 - Inventory summary API consistency flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - PRD-16 - Inventory summary API consistency", async ({
  page: p,
}) =>
  safe(p, async () => {
    const d = await completeCatalog(p);
    expect(d.displayCounts.totalProducts).toBe(d.pagination.total);
    expect(d.displayCounts.inStockCount + d.displayCounts.outOfStockCount).toBe(
      d.pagination.total,
    );
    expect(d.displayCounts.inStockCount).toBe(
      d.products.filter((x) => Number(x.inventory.qtyAvailable) > 0).length,
    );
  }));
/**
 * Test ID: PRD-17
 * Role: Admin
 * Module: Products
 * Objective: Verify PRD-17 - Sync availability and read-only listing using the explicit actions and assertions in this test.
 * Steps: Follow the PRD-17 - Sync availability and read-only listing flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - PRD-17 - Sync availability and read-only listing", async ({
  page: p,
}) =>
  safe(p, async () => {
    await open(p);
    await expect(
      main(p).getByRole("button", { name: "Sync", exact: true }),
    ).toBeEnabled();
    await expect(
      main(p)
        .getByRole("button", {
          name: /^(add product|create product|edit|delete|save)/i,
        })
        .filter({ visible: true }),
    ).toHaveCount(0); /* Never click Sync: it may modify external data. */
  }));
/**
 * Test ID: PRD-18
 * Role: Admin
 * Module: Products
 * Objective: Verify PRD-18 - Product catalog navigation restoration using the explicit actions and assertions in this test.
 * Steps: Follow the PRD-18 - Product catalog navigation restoration flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - PRD-18 - Product catalog navigation restoration", async ({
  page: p,
}) =>
  safe(p, async () => {
    const d = await open(p);
    await p
      .getByRole("complementary")
      .getByRole("button", { name: "Assets", exact: true })
      .click();
    await expect
      .poll(() => new URL(p.url()).searchParams.get("section"))
      .toBe("Assets");
    const restored = await capture(p, 20, () =>
      p
        .getByRole("complementary")
        .getByRole("button", { name: "Products", exact: true })
        .click(),
    );
    await expect(search(p)).toHaveValue("");
    await verifyRows(p, restored.products);
    expect(restored.pagination.total).toBe(d.pagination.total);
  }));
