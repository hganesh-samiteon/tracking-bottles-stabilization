import { test, expect, type Page } from "@playwright/test";
import { openAssetList } from "../../helpers/asset-list-filter.helper";
import { protectAssetEditRequests } from "../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(120000);

type Truck = {
  id: number;
  truckNumber: string;
  plateNumber: string | null;
  vin: string | null;
  make: string | null;
  model: string | null;
  year: number | null;
  status: string;
  warehouseId: number;
  warehouse: { id: number; name: string } | null;
  loadedAssetCount: number;
  assignedOrderCount: number;
  currentManifest: {
    manifestNumber: string;
    driver: { name: string } | null;
  } | null;
  readyForDispatch: boolean;
  label: string | null;
  maxCylinderCapacity: number | null;
  maxPayloadKg: string | null;
  registrationExpiry: string | null;
  insuranceExpiry: string | null;
  lastInspectionDate: string | null;
  nextInspectionDate: string | null;
  isActive: boolean;
};
type Fleet = {
  trucks: Truck[];
  pagination: {
    total: number;
    limit: number;
    page: number;
    totalPages: number;
  };
  displayCounts: {
    total: number;
    availableCount: number;
    maintenanceCount: number;
    inactiveCount: number;
  };
};
const main = (p: Page) => p.getByRole("main");
const table = (p: Page) => main(p).getByRole("table").filter({ visible: true });
const rows = (p: Page) =>
  table(p)
    .locator("tbody tr")
    .filter({ has: p.locator("td:nth-child(8)") });
const search = (p: Page) => main(p).getByRole("searchbox");
async function safe(
  p: Page,
  action: (
    writes: Awaited<ReturnType<typeof protectAssetEditRequests>>,
  ) => Promise<void>,
  expected = 0,
) {
  const writes = await protectAssetEditRequests(p);
  try {
    await action(writes);
  } catch (e) {
    console.log(
      "FAILURE SCREEN:",
      await p
        .locator("body")
        .ariaSnapshot({ timeout: 3000 })
        .catch(() => ""),
    );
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
    expect.soft(unexpected).toHaveLength(expected);
  }
}
async function open(p: Page): Promise<Fleet> {
  await openAssetList(p);
  const pending = p.waitForResponse(
    (r) =>
      r.request().method() === "GET" &&
      new URL(r.url()).origin === new URL(p.url()).origin &&
      new URL(r.url()).pathname === "/api/proxy/trucks",
    { timeout: 25000 },
  );
  const sidebar = p.getByRole("complementary");
  await sidebar.getByRole("button", { name: "Trucks", exact: true }).click();
  const overview = sidebar.getByRole("button", {
    name: "Truck Overview",
    exact: true,
  });
  await expect(overview).toBeVisible();
  if (new URL(p.url()).searchParams.get("view") !== "Truck Overview")
    await overview.click();
  const response = await pending;
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.success).toBe(true);
  const data = body.data as Fleet;
  expect(data.trucks.length).toBeGreaterThan(0);
  expect(data.trucks.length).toBe(data.pagination.total);
  console.log(
    "FLEET API:",
    response.url(),
    JSON.stringify(data.pagination),
    JSON.stringify(data.displayCounts),
  );
  await expect(search(p)).toBeVisible();
  await expect(table(p)).toBeVisible();
  await expect(rows(p)).toHaveCount(Math.min(20, data.trucks.length));
  return data;
}

function choose(f: Fleet, predicate: (t: Truck) => boolean): Truck {
  const t = f.trucks.find(predicate);
  expect(t, "Required truck fixture exists").toBeDefined();
  return t!;
}
async function detail(p: Page, t: Truck): Promise<Truck> {
  // Search first so the selected truck is reachable even beyond page one.
  await search(p).fill(t.truckNumber);
  const cell = table(p).getByRole("cell", { name: t.truckNumber, exact: true });
  await expect(cell).toBeVisible();
  const pending = p.waitForResponse(
    (r) =>
      r.request().method() === "GET" &&
      new URL(r.url()).origin === new URL(p.url()).origin &&
      new URL(r.url()).pathname === `/api/proxy/trucks/${t.id}`,
    { timeout: 20000 },
  );
  await cell.click();
  const r = await pending;
  expect(r.status()).toBe(200);
  const b = await r.json();
  expect(b.success).toBe(true);
  const d = b.data as Truck;
  expect(d.id).toBe(t.id);
  expect(d.truckNumber).toBe(t.truckNumber);
  await expect(
    main(p).getByRole("heading", { name: t.truckNumber, exact: true }),
  ).toBeVisible();
  await expect(
    main(p).getByRole("heading", { name: /Orders on this truck/ }),
  ).toBeVisible();
  expect(new URL(p.url()).searchParams.get("truckId")).toBe(String(t.id));
  return d;
}
type Order = {
  id: number;
  orderNumber: string;
  status: string;
  deliveryType: string;
  plannedDate: string | null;
  customer: { name: string } | null;
  destinationLocation: { name: string } | null;
  warehouse: { id: number };
  truckDetails: { truckId: number; truckNumber: string } | null;
  deliveryProgress: { qtyOrdered: number; qtyDelivered: number };
};
type Asset = {
  barcode: string;
  product: string;
  assetType: { code: string };
  fillStatus: string;
  assetStatus: string;
  isPallet: boolean;
};
function get<T>(p: Page, path: string) {
  return p
    .waitForResponse(
      (r) =>
        r.request().method() === "GET" &&
        new URL(r.url()).origin === new URL(p.url()).origin &&
        new URL(r.url()).pathname === path,
      { timeout: 20000 },
    )
    .then(async (r) => {
      expect(r.status()).toBe(200);
      const b = await r.json();
      expect(b.success).toBe(true);
      return b.data as T;
    });
}
async function operational(p: Page, predicate: (t: Truck) => boolean) {
  const f = await open(p);
  const t = choose(f, predicate);
  const base = `/api/proxy/truck-loads/by-truck/${t.id}`;
  const [d, orders, assets] = await Promise.all([
    detail(p, t),
    get<Order[]>(p, base),
    get<{ totalAssets: number; assets: Asset[] }>(p, base + "/assets"),
  ]);
  return { t: d, orders, assets };
}
const empty = (t: Truck) =>
  t.status === "AVAILABLE" && !t.assignedOrderCount && !t.loadedAssetCount;
const loaded = (t: Truck) =>
  t.status === "AVAILABLE" && t.loadedAssetCount > 0 && !!t.currentManifest;
const assigned = (t: Truck) =>
  t.status === "ON_TRIP" && t.assignedOrderCount > 0;
const title = (s: string) =>
  s
    .toLowerCase()
    .split("_")
    .map((x) => x.charAt(0).toUpperCase() + x.slice(1))
    .join(" ");
async function assignment(p: Page) {
  const { t } = await operational(p, empty);
  const [data] = await Promise.all([
    get<{ orders: Order[] }>(p, "/api/proxy/orders/by-status"),
    main(p)
      .getByRole("button", { name: "Assign Orders", exact: true })
      .first()
      .click(),
  ]);
  const d = p.getByRole("dialog", { name: "Assign Orders", exact: true });
  await expect(d).toBeVisible();
  const orders = data.orders.filter(
    (o) =>
      o.deliveryType === "DOORSTEP_DELIVERY" &&
      o.truckDetails?.truckId !== t.id,
  );
  expect(orders.length).toBeGreaterThan(0);
  const row = (o: Order) =>
    d.getByRole("checkbox", {
      name: new RegExp(o.orderNumber.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
    });
  await expect(row(orders[0])).toBeVisible();
  return {
    t,
    d,
    orders,
    row,
    submit: d.getByRole("button", { name: /^Assign (?:Orders|\d+ Orders?)$/ }),
  };
}
/**
 * Test ID: TRK-17
 * Role: Admin
 * Module: Trucks
 * Objective: Verify TRK-17 - Assignment dialog and defaults using the explicit actions and assertions in this test.
 * Steps: Follow the TRK-17 - Assignment dialog and defaults flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - TRK-17 - Assignment dialog and defaults", async ({ page: p }) =>
  safe(p, async () => {
    const { d, orders, row, submit, t } = await assignment(p);
    await expect(d.getByRole("searchbox")).toBeVisible();
    await expect(submit).toBeDisabled();
    await expect(d.getByText("0 selected", { exact: true })).toBeVisible();
    for (const label of [
      "All dates",
      "Planned today",
      "Tomorrow",
      "All",
      "Open",
      "Partial Delivered",
      "Select all",
    ])
      await expect(
        d.getByRole("button", { name: label, exact: true }),
      ).toBeVisible();
    for (const o of orders) {
      expect(o.warehouse.id).toBe(t.warehouseId);
      await expect(row(o)).toBeVisible();
    }
  }));
/**
 * Test ID: TRK-18
 * Role: Admin
 * Module: Trucks
 * Objective: Verify TRK-18 - Assignment search and filters using the explicit actions and assertions in this test.
 * Steps: Follow the TRK-18 - Assignment search and filters flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - TRK-18 - Assignment search and filters", async ({ page: p }) =>
  safe(p, async () => {
    const { d, orders, row } = await assignment(p);
    const q = d.getByRole("searchbox");
    await q.fill(orders[0].orderNumber);
    await expect(row(orders[0])).toBeVisible();
    for (const o of orders.slice(1))
      if (!o.orderNumber.includes(orders[0].orderNumber))
        await expect(row(o)).toHaveCount(0);
    await q.fill("NO-ORDER-" + Date.now());
    await expect(d.getByRole("checkbox")).toHaveCount(0);
    await q.fill("");
    await d.getByRole("button", { name: "Open", exact: true }).click();
    for (const o of orders)
      if (o.status === "OPEN") await expect(row(o)).toBeVisible();
      else await expect(row(o)).toHaveCount(0);
    await d
      .getByRole("button", { name: "Partial Delivered", exact: true })
      .click();
    for (const o of orders)
      if (o.status === "PARTIAL_DELIVERED") await expect(row(o)).toBeVisible();
      else await expect(row(o)).toHaveCount(0);
    await d.getByRole("button", { name: "All", exact: true }).click();
    for (const o of orders) await expect(row(o)).toBeVisible();
  }));
/**
 * Test ID: TRK-19
 * Role: Admin
 * Module: Trucks
 * Objective: Verify TRK-19 - Locked orders and bulk selection using the explicit actions and assertions in this test.
 * Steps: Follow the TRK-19 - Locked orders and bulk selection flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - TRK-19 - Locked orders and bulk selection", async ({ page: p }) =>
  safe(p, async () => {
    const { d, orders, row, submit } = await assignment(p);
    const locked = orders.filter((o) => o.truckDetails);
    const free = orders.filter((o) => !o.truckDetails);
    expect(locked.length).toBeGreaterThan(0);
    expect(free.length).toBeGreaterThan(0);
    for (const o of locked) {
      await expect(row(o)).toBeDisabled();
      await expect(row(o)).toContainText(
        "Already on " + o.truckDetails!.truckNumber,
      );
    }
    await d.getByRole("button", { name: "Select all", exact: true }).click();
    await expect(
      d.getByText(`${free.length} selected`, { exact: true }),
    ).toBeVisible();
    await expect(submit).toBeEnabled();
    for (const o of locked) await expect(row(o)).toBeDisabled();
  }));
/**
 * Test ID: TRK-20
 * Role: Admin
 * Module: Trucks
 * Objective: Verify TRK-20 - Assignment request payload blocked using the explicit actions and assertions in this test.
 * Steps: Follow the TRK-20 - Assignment request payload blocked flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The captured request payload matches the asserted contract; the intercepted request is not a persistent application change.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - TRK-20 - Assignment request payload blocked", async ({
  page: p,
}) =>
  safe(
    p,
    async (writes) => {
      const { t, orders, row, submit, d } = await assignment(p);
      const o = orders.find((o) => !o.truckDetails);
      expect(o).toBeDefined();
      await row(o!).click();
      await expect(d.getByText("1 selected", { exact: true })).toBeVisible();
      await submit.click({ timeout: 10000 });
      await expect
        .poll(
          () =>
            writes.filter((w) => w.origin === new URL(p.url()).origin).length,
          { timeout: 10000 },
        )
        .toBeGreaterThan(0);
      const w = writes.filter((w) => w.origin === new URL(p.url()).origin);
      console.log("BLOCKED ASSIGNMENT:", JSON.stringify(w));
      expect(w).toHaveLength(1);
      expect(w[0].endpoint).toMatch(/\/api\/proxy\/(truck|order)/);
      const values = (v: unknown): unknown[] =>
        v !== null && typeof v === "object"
          ? Object.values(v).flatMap(values)
          : [v];
      const ids = values(w[0].payload).map(String);
      const segments = w[0].endpoint.split("/");
      expect([...ids, ...segments]).toContain(String(o!.id));
      expect([...ids, ...segments]).toContain(String(t.id));
    },
    1,
  ));
/**
 * Test ID: TRK-21
 * Role: Admin
 * Module: Trucks
 * Objective: Verify TRK-21 - Assigned orders API consistency using the explicit actions and assertions in this test.
 * Steps: Follow the TRK-21 - Assigned orders API consistency flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - TRK-21 - Assigned orders API consistency", async ({ page: p }) =>
  safe(p, async () => {
    const { orders, t } = await operational(p, assigned);
    expect(orders.length).toBeGreaterThan(0);
    await expect(
      main(p).getByRole("heading", {
        name: new RegExp(`Orders on this truck.*${orders.length}$`),
      }),
    ).toBeVisible();
    for (const o of orders) {
      const r = main(p)
        .getByRole("row")
        .filter({
          has: p.getByRole("cell", { name: o.orderNumber, exact: true }),
        });
      await expect(r).toHaveCount(1);
      await expect(r).toContainText(
        o.customer?.name ?? o.destinationLocation?.name ?? "",
      );
      await expect(r).toContainText(title(o.status));
      await expect(r).toContainText(
        `${o.deliveryProgress.qtyDelivered}/${o.deliveryProgress.qtyOrdered}`,
      );
      await expect(
        r.getByRole("button", {
          name: `View delivery progress for ${o.orderNumber}`,
        }),
      ).toBeVisible();
    }
    expect(t.status).toBe("ON_TRIP");
    await expect(
      main(p).getByRole("button", { name: "Assign Orders", exact: true }),
    ).toHaveCount(0);
  }));
/**
 * Test ID: TRK-22
 * Role: Admin
 * Module: Trucks
 * Objective: Verify TRK-22 - Loaded asset API consistency using the explicit actions and assertions in this test.
 * Steps: Follow the TRK-22 - Loaded asset API consistency flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - TRK-22 - Loaded asset API consistency", async ({ page: p }) =>
  safe(p, async () => {
    const { assets } = await operational(p, loaded);
    expect(assets.totalAssets).toBe(assets.assets.length);
    expect(assets.assets.length).toBeGreaterThan(0);
    const cylinders = assets.assets.filter((a) => !a.isPallet);
    await expect(
      main(p).getByRole("heading", {
        name: new RegExp(`On the truck.*${cylinders.length} cyl`),
      }),
    ).toBeVisible();
    const table = main(p)
      .getByRole("table")
      .filter({
        has: p.getByRole("columnheader", { name: "Barcode", exact: true }),
      });
    await expect(table.locator("tbody tr")).toHaveCount(assets.assets.length);
    for (const a of assets.assets) {
      const r = table
        .getByRole("row")
        .filter({ has: p.getByRole("cell", { name: a.barcode, exact: true }) });
      await expect(r).toHaveCount(1);
      for (const v of [
        a.product,
        a.assetType.code,
        title(a.fillStatus),
        title(a.assetStatus),
      ])
        await expect(
          r.getByRole("cell", { name: v, exact: true }),
        ).toBeVisible();
    }
  }));
/**
 * Test ID: TRK-23
 * Role: Admin
 * Module: Trucks
 * Objective: Verify TRK-23 - Manifest and generation eligibility using the explicit actions and assertions in this test.
 * Steps: Follow the TRK-23 - Manifest and generation eligibility flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - TRK-23 - Manifest and generation eligibility", async ({
  page: p,
}) =>
  safe(p, async () => {
    const { t } = await operational(p, loaded);
    expect(t.currentManifest).not.toBeNull();
    await expect(main(p)).toContainText(t.currentManifest!.manifestNumber);
    await expect(main(p)).toContainText(t.currentManifest!.driver!.name);
    await expect(
      main(p).getByRole("button", { name: "View Manifest PDF", exact: true }),
    ).toBeEnabled();
    await expect(
      main(p).getByRole("button", { name: "Regenerate Manifest", exact: true }),
    ).toBeEnabled();
    await main(p).getByRole("button", { name: "Back", exact: true }).click();
    await expect(search(p)).toBeVisible();
    const f = await open(p);
    await detail(p, choose(f, empty));
    await expect(
      main(p).getByRole("button", { name: "Generate Manifest", exact: true }),
    ).toBeDisabled();
  }));
/**
 * Test ID: TRK-24
 * Role: Admin
 * Module: Trucks
 * Objective: Verify TRK-24 - Cancel and restore navigation using the explicit actions and assertions in this test.
 * Steps: Follow the TRK-24 - Cancel and restore navigation flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - TRK-24 - Cancel and restore navigation", async ({ page: p }) =>
  safe(p, async () => {
    const { d, orders, row } = await assignment(p);
    const o = orders.find((o) => !o.truckDetails);
    expect(o).toBeDefined();
    await row(o!).click();
    await expect(d.getByText("1 selected", { exact: true })).toBeVisible();
    await d.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(d).toBeHidden();
    await main(p)
      .getByRole("button", { name: "Assign Orders", exact: true })
      .first()
      .click();
    await expect(d).toBeVisible();
    await expect(d.getByText("0 selected", { exact: true })).toBeVisible();
    await d.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(d).toBeHidden();
    await main(p).getByRole("button", { name: "Back", exact: true }).click();
    await expect(search(p)).toBeVisible();
    await expect(table(p)).toBeVisible();
    expect(new URL(p.url()).searchParams.get("truckId")).toBeNull();
  }));
