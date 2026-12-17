import {
  test,
  expect,
  type Page,
  type Response,
  type Locator,
} from "@playwright/test";
import { openAssetList } from "../../helpers/asset-list-filter.helper";
import { protectAssetEditRequests } from "../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });
test.describe.configure({ timeout: 120000 });
type Order = {
  id: number;
  orderNumber: string;
  orderType: string;
  status: string;
  deliveryType: string;
  customer: { name: string } | null;
  warehouse: { id: number; name: string } | null;
  destinationLocation: { name: string } | null;
  truckDetails: { truckNumber: string } | null;
};
type Data = {
  orders: Order[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  displayCounts: Record<string, number>;
};
const main = (p: Page) => p.getByRole("main");
const button = (root: Locator, name: string) =>
  root.getByRole("button", { name, exact: true });
const rows = (p: Page) =>
  main(p)
    .getByRole("table")
    .locator("tbody tr")
    .filter({ has: p.locator("td") });
const search = (p: Page) => main(p).getByRole("searchbox");
const pretty = (s: string) =>
  s
    .toLowerCase()
    .split("_")
    .map((x) => x.charAt(0).toUpperCase() + x.slice(1))
    .join(" ");
const orderFor = (o: Order) =>
  o.orderType === "inter_branch"
    ? o.destinationLocation?.name
    : o.customer?.name;
const delivery = (o: Order) =>
  o.orderType === "customer_order"
    ? pretty(o.deliveryType)
    : o.deliveryType === "SELF_PICKUP"
      ? "Pickup"
      : o.deliveryType === "DOORSTEP_DELIVERY"
        ? "Delivery"
        : pretty(o.deliveryType);
const isList = (p: Page, r: Response) => {
  const u = new URL(r.url());
  return (
    u.origin === new URL(p.url()).origin &&
    u.pathname === "/api/proxy/orders" &&
    r.request().method() === "GET"
  );
};
async function capture(
  p: Page,
  action: () => Promise<unknown>,
  predicate: (u: URL) => boolean = () => true,
) {
  const [r] = await Promise.all([
    p.waitForResponse((r) => isList(p, r) && predicate(new URL(r.url())), {
      timeout: 20000,
    }),
    action(),
  ]);
  expect(r.status()).toBe(200);
  const b = await r.json();
  expect(b.success).toBe(true);
  const data = b.data as Data;
  expect(Array.isArray(data.orders)).toBe(true);
  console.log(
    "ORDER QUERY:",
    new URL(r.url()).search,
    "PAGINATION:",
    JSON.stringify(data.pagination),
    "COUNTS:",
    JSON.stringify(data.displayCounts),
  );
  return data;
}
async function open(p: Page) {
  const writes = await protectAssetEditRequests(p);
  await openAssetList(p);
  const nav = p.getByRole("navigation");
  const child = button(nav, "Order List");
  if (!(await child.isVisible())) await button(nav, "Orders").click();
  await expect(child).toBeVisible();
  const data = await capture(
    p,
    () => child.click(),
    (u) => u.searchParams.get("page") === "1",
  );
  await expect(
    p.getByRole("heading", { name: "Order List", exact: true }),
  ).toBeVisible();
  await expect(main(p).getByRole("table")).toBeVisible();
  await expect(search(p)).toBeVisible();
  return { data, writes };
}
async function validate(p: Page, d: Data) {
  const { orders, pagination: q } = d;
  expect(new Set(orders.map((o) => o.id)).size).toBe(orders.length);
  expect(orders.length).toBeLessThanOrEqual(q.limit);
  if (!orders.length) {
    expect(q.total).toBe(0);
    await expect(main(p).getByRole("table").locator("tbody")).not.toContainText(
      /Loading/i,
    );
    await expect(
      main(p)
        .getByText(/(?:No orders|No results|No records|No data|0 rows)/i)
        .first(),
    ).toBeVisible();
    return;
  }
  await expect(rows(p)).toHaveCount(orders.length);
  for (const o of orders) {
    const row = rows(p).filter({
      has: p.getByRole("cell", { name: o.orderNumber, exact: true }),
    });
    await expect(row).toHaveCount(1);
    const c = row.getByRole("cell");
    await expect(c).toHaveCount(7);
    await expect(c.nth(0)).toHaveText(o.orderNumber);
    if (o.warehouse) await expect(c.nth(1)).toHaveText(o.warehouse.name);
    const target = orderFor(o);
    if (target) await expect(c.nth(2)).toHaveText(target);
    await expect(c.nth(3)).toHaveText(pretty(o.orderType));
    if (o.truckDetails)
      await expect(c.nth(4)).toHaveText(o.truckDetails.truckNumber);
    else await expect(c.nth(4)).toHaveText(/^(?:—|–|-)?$/);
    await expect(c.nth(5)).toHaveText(delivery(o));
    await expect(c.nth(6)).toHaveText(pretty(o.status));
  }
  const start = (q.page - 1) * q.limit + 1,
    end = start + orders.length - 1;
  await expect(
    main(p).getByText(
      new RegExp(`^${start}\\s*[–—-]\\s*${end}\\s+of\\s+${q.total}$`),
    ),
  ).toBeVisible();
}
async function query(p: Page, value: string) {
  const data = await capture(p, () => search(p).fill(value));
  await validate(p, data);
  return data;
}
async function filters(p: Page) {
  const filterButton = main(p).getByRole("button", {
    name: /^Filters\b/i,
  });

  await expect(filterButton).toHaveCount(1);

  await expect(filterButton).toBeVisible({
    timeout: 15000,
  });

  console.log(
    "FILTER BUTTON:",
    await filterButton.innerText()
  );

  await filterButton.click({
    timeout: 10000,
  });

  const d = p.getByRole("dialog", {
    name: "Filter Orders",
    exact: true,
  });

  await expect(d).toBeVisible();

  return d;
}
async function choose(p: Page, d: Locator, index: number, name: string) {
  const combo = d.getByRole("combobox").nth(index);
  await combo.click();
  await p
    .getByRole("option", { name, exact: true })
    .filter({ visible: true })
    .click();
  await expect(combo.locator('[data-slot="select-value"]')).toHaveText(name);
}
async function apply(p: Page, d: Locator) {
  console.log("FILTER FORM:", await d.ariaSnapshot());
  const data = await capture(p, () => button(d, "Apply Filters").click());
  await expect(d).toBeHidden();
  await validate(p, data);
  return data;
}
async function reset(p: Page) {
  const d = await filters(p);
  await button(d, "Clear All").click();
  if (await d.isVisible()) return apply(p, d);
  throw new Error(
    "Clear All closed dialog; inspect reset request and adjust helper",
  );
}
function noWrites(w: Awaited<ReturnType<typeof protectAssetEditRequests>>) {
  expect(w).toHaveLength(0);
}

/**
 * Test ID: ORD-01
 * Role: Admin
 * Module: Orders
 * Objective: Verify ORD-01 - Order List accessibility using the explicit actions and assertions in this test.
 * Steps: Follow the ORD-01 - Order List accessibility flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - ORD-01 - Order List accessibility", async ({ page: p }) => {
  const { writes } = await open(p);
  await expect(p).toHaveURL(/view=Order\+List/);
  noWrites(writes);
});
/**
 * Test ID: ORD-02
 * Role: Admin
 * Module: Orders
 * Objective: Verify ORD-02 - Table headers, actions and summary using the explicit actions and assertions in this test.
 * Steps: Follow the ORD-02 - Table headers, actions and summary flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - ORD-02 - Table headers, actions and summary", async ({
  page: p,
}) => {
  const { data, writes } = await open(p);
  await expect(main(p).getByRole("columnheader")).toHaveText([
    "Order No.",
    "Branch",
    "Order For",
    "Order Type",
    "Truck",
    "Delivery Type",
    "Status",
  ]);
  for (const n of ["Filters", "Export", "Sync Orders"])
    await expect(button(main(p), n)).toBeEnabled();
  const labels: Record<string, string> = {
    TOTAL: "Total Orders",
    OPEN: "Open",
    OUT_FOR_DELIVERY: "Out for Delivery",
    DELIVERED: "Delivered",
    PARTIAL_DELIVERED: "Partial Delivered",
    DELIVERY_FAILED: "Delivery Failed",
  };
  const snapshot = await main(p).ariaSnapshot();
  const summary = snapshot.split("- table:")[0];
  for (const [k, n] of Object.entries(labels))
    expect(summary).toMatch(
      new RegExp(`${n}\\s+${data.displayCounts[k]}\\b`, "i"),
    );
  noWrites(writes);
});
/**
 * Test ID: ORD-03
 * Role: Admin
 * Module: Orders
 * Objective: Verify ORD-03 - Order listing API and UI consistency using the explicit actions and assertions in this test.
 * Steps: Follow the ORD-03 - Order listing API and UI consistency flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - ORD-03 - Order listing API and UI consistency", async ({
  page: p,
}) => {
  const { data, writes } = await open(p);
  expect(data.orders.length).toBeGreaterThan(0);
  await validate(p, data);
  noWrites(writes);
});
/**
 * Test ID: ORD-04
 * Role: Admin
 * Module: Orders
 * Objective: Verify ORD-04 - Search by order number using the explicit actions and assertions in this test.
 * Steps: Follow the ORD-04 - Search by order number flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - ORD-04 - Search by order number", async ({ page: p }) => {
  const { data, writes } = await open(p);
  const target = data.orders[0];
  expect(target).toBeTruthy();
  const found = await query(p, target.orderNumber);
  expect(found.orders.some((o) => o.id === target.id)).toBe(true);
  for (const o of found.orders)
    expect(o.orderNumber.toLowerCase()).toContain(
      target.orderNumber.toLowerCase(),
    );
  noWrites(writes);
});
/**
 * Test ID: ORD-05
 * Role: Admin
 * Module: Orders
 * Objective: Verify ORD-05 - Search by customer using the explicit actions and assertions in this test.
 * Steps: Follow the ORD-05 - Search by customer flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - ORD-05 - Search by customer", async ({ page: p }) => {
  const { data, writes } = await open(p);
  const target = data.orders.find(
    (o) => o.orderType === "customer_order" && o.customer,
  );
  if (!target?.customer) throw new Error("No customer order fixture");
  const name = target.customer.name;
  const found = await query(p, name);
  expect(found.orders.length).toBeGreaterThan(0);
  for (const o of found.orders)
    expect(orderFor(o)?.toLowerCase()).toContain(name.toLowerCase());
  noWrites(writes);
});
/**
 * Test ID: ORD-06
 * Role: Admin
 * Module: Orders
 * Objective: Verify ORD-06 - Invalid order search using the explicit actions and assertions in this test.
 * Steps: Follow the ORD-06 - Invalid order search flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - ORD-06 - Invalid order search", async ({ page: p }) => {
  const { writes } = await open(p);
  const found = await query(p, `AUTO-NO-ORDER-${Date.now()}`);
  expect(found.pagination.total).toBe(0);
  noWrites(writes);
});
/**
 * Test ID: ORD-07
 * Role: Admin
 * Module: Orders
 * Objective: Verify ORD-07 - Clear search and restore orders using the explicit actions and assertions in this test.
 * Steps: Follow the ORD-07 - Clear search and restore orders flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - ORD-07 - Clear search and restore orders", async ({
  page: p,
}) => {
  const { data, writes } = await open(p);
  await query(p, `AUTO-NO-ORDER-${Date.now()}`);
  const restored = await query(p, "");
  expect(restored.pagination.total).toBe(data.pagination.total);
  expect(restored.pagination.page).toBe(1);
  noWrites(writes);
});
/**
 * Test ID: ORD-08
 * Role: Admin
 * Module: Orders
 * Objective: Verify ORD-08 - Order status filters using the explicit actions and assertions in this test.
 * Steps: Follow the ORD-08 - Order status filters flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - ORD-08 - Order status filters", async ({ page: p }) => {
  const { writes } = await open(p);
  for (const status of [
    "Open",
    "Out For Delivery",
    "Delivered",
    "Partial Delivered",
    "Delivery Failed",
    "Cancelled",
  ]) {
    const d = await filters(p);
    await choose(p, d, 1, status);
    const data = await apply(p, d);
    for (const o of data.orders) expect(pretty(o.status)).toBe(status);
    console.log("STATUS FILTER:", status, data.pagination.total);
  }
  noWrites(writes);
});
/**
 * Test ID: ORD-09
 * Role: Admin
 * Module: Orders
 * Objective: Verify ORD-09 - Order type, delivery and branch filters using the explicit actions and assertions in this test.
 * Steps: Follow the ORD-09 - Order type, delivery and branch filters flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - ORD-09 - Order type, delivery and branch filters", async ({
  page: p,
}) => {
  const { data, writes } = await open(p);
  for (const type of ["Customer Order", "Inter Branch", "Po Refilling"]) {
    const d = await filters(p);
    await choose(p, d, 0, type);
    const result = await apply(p, d);
    for (const o of result.orders) expect(pretty(o.orderType)).toBe(type);
  }
  await reset(p);
  for (const [label, api] of [
    ["Pickup", "SELF_PICKUP"],
    ["Delivery", "DOORSTEP_DELIVERY"],
  ]) {
    const d = await filters(p);
    await choose(p, d, 2, label);
    const result = await apply(p, d);
    for (const o of result.orders) expect(o.deliveryType).toBe(api);
  }
  await reset(p);
  const branch = data.orders.find((o) => o.warehouse)?.warehouse;
  if (!branch) throw new Error("No branch fixture");
  const d = await filters(p);
  await button(d, "All Branches").click();
  console.log("BRANCH PICKER:", await p.locator("body").ariaSnapshot());
  const branchPicker = p
    .getByRole("dialog", {
      name: "",
      exact: true,
    })
    .filter({
      has: p.getByRole("checkbox"),
      visible: true,
    });

  await expect(branchPicker).toHaveCount(1);
  await expect(branchPicker).toBeVisible();

  const option = branchPicker.getByText(branch.name, {
    exact: true,
  });

  await expect(option).toHaveCount(1);
  await expect(option).toBeVisible();

  await option.click();

  console.log("SELECTED BRANCH:", branch.name);
  console.log("BRANCH PICKER:", await branchPicker.ariaSnapshot());
  await d.getByRole("heading").click();
  const filtered = await apply(p, d);
  expect(filtered.orders.length).toBeGreaterThan(0);
  for (const o of filtered.orders) expect(o.warehouse?.id).toBe(branch.id);
  noWrites(writes);
});
/**
 * Test ID: ORD-10
 * Role: Admin
 * Module: Orders
 * Objective: Verify ORD-10 - Pagination next and previous using the explicit actions and assertions in this test.
 * Steps: Follow the ORD-10 - Pagination next and previous flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - ORD-10 - Pagination next and previous", async ({ page: p }) => {
  const { data, writes } = await open(p);
  expect(data.pagination.totalPages).toBeGreaterThan(1);
  const second = await capture(
    p,
    () => button(main(p), "2").click(),
    (u) => u.searchParams.get("page") === "2",
  );
  expect(second.pagination.page).toBe(2);
  await validate(p, second);
  const ids = new Set(data.orders.map((o) => o.id));
  for (const o of second.orders) expect(ids.has(o.id)).toBe(false);
  const first = await capture(
    p,
    () => button(main(p), "1").click(),
    (u) => u.searchParams.get("page") === "1",
  );
  expect(first.pagination.page).toBe(1);
  await validate(p, first);
  expect(first.orders.map((o) => o.id)).toEqual(data.orders.map((o) => o.id));
  noWrites(writes);
});
