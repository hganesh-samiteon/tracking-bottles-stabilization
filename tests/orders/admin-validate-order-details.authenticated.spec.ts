import {
  test,
  expect,
  type Page,
  type Locator,
  type Response,
} from "@playwright/test";
import { openAssetList } from "../../helpers/asset-list-filter.helper";
import { protectAssetEditRequests } from "../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(120000);
type Ref = { id: number; name: string };
type Cylinder = {
  barcode: string;
  serialNumber: string;
  orderAssetStatus: string;
};
type Line = {
  id: number;
  product: Ref;
  uom: Ref;
  qtyOrdered: string;
  qtyDelivered: string;
  deliveredCylinders?: Cylinder[];
};
type Order = {
  id: number;
  orderNumber: string;
  orderType: string;
  status: string;
  deliveryType: string;
  customer: Ref | null;
  warehouse: Ref;
  sourceLocation: Ref | null;
  destinationLocation: Ref | null;
  orderDate: string;
  plannedDate: string | null;
  shippingAddress: { street?: string; city?: string; zip?: string } | null;
  lines: Line[];
  truck_details: { truckNumber: string; driverName: string | null } | null;
  manifest: { manifestNumber: string; pdfUrl: string } | null;
  deliveryVerification: {
    signatureImageUrl: string | null;
    deliveryImageUrls: string[];
    acceptedBy: string;
    deliveredAssetCount: number;
    deliveredBy: { firstName: string; lastName: string };
  } | null;
};
type ListOrder = Omit<Order, "lines"> & {
  deliveryProgress: {
    qtyOrdered: number;
    qtyDelivered: number;
    qtyRemaining: number;
    lines: { orderLineId: number; qtyOrdered: number; qtyDelivered: number }[];
  };
};
const origin = "https://bighorn-bottling.vercel.app";
const main = (p: Page) => p.getByRole("main");
const text = (m: Locator, value: string) =>
  m.getByText(value, { exact: true }).filter({ visible: true }).first();
const btn = (m: Locator, name: string) =>
  m.getByRole("button", { name, exact: true });
const pretty = (s: string) =>
  s
    .toLowerCase()
    .split("_")
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
const delivery = (o: Order) =>
  o.deliveryType === "SELF_PICKUP"
    ? o.orderType === "customer_order"
      ? "Self Pickup"
      : "Pickup"
    : o.orderType === "customer_order"
      ? "Doorstep Delivery"
      : "Delivery";
const isGet = (r: Response, path: string) => {
  const u = new URL(r.url());
  return (
    u.origin === origin && u.pathname === path && r.request().method() === "GET"
  );
};
async function listResponse(r: Response): Promise<ListOrder[]> {
  expect(r.status()).toBe(200);
  const b = await r.json();
  expect(b.success).toBe(true);
  expect(Array.isArray(b.data.orders)).toBe(true);
  return b.data.orders;
}
async function openList(p: Page) {
  await openAssetList(p);
  await p
    .getByRole("navigation")
    .getByRole("button", { name: "Orders", exact: true })
    .click();
  const [r] = await Promise.all([
    p.waitForResponse(
      (r) =>
        isGet(r, "/api/proxy/orders") &&
        new URL(r.url()).searchParams.get("limit") === "20",
    ),
    p
      .getByRole("navigation")
      .getByRole("button", { name: "Order List", exact: true })
      .click(),
  ]);
  await expect(main(p).getByRole("searchbox")).toBeVisible();
  return listResponse(r);
}
async function openDetail(p: Page, number: string, partial = false) {
  let orders = await openList(p);
  const m = main(p);
  if (partial) {
    await m.getByRole("button", { name: /^Filters\b/ }).click();
    const d = p.getByRole("dialog", { name: "Filter Orders", exact: true });
    await d.getByRole("combobox").nth(1).click();
    await p
      .getByRole("option", { name: "Partial Delivered", exact: true })
      .click();
    const [r] = await Promise.all([
      p.waitForResponse(
        (r) =>
          isGet(r, "/api/proxy/orders") &&
          new URL(r.url()).searchParams.get("status") === "PARTIAL_DELIVERED",
      ),
      btn(d, "Apply Filters").click(),
    ]);
    orders = await listResponse(r);
    expect(orders.length, "Partial Delivered fixture required").toBeGreaterThan(
      0,
    );
    number = orders[0].orderNumber;
  } else {
    const [r] = await Promise.all([
      p.waitForResponse(
        (r) =>
          isGet(r, "/api/proxy/orders") &&
          new URL(r.url()).searchParams.get("search") === number,
      ),
      m.getByRole("searchbox").fill(number),
    ]);
    orders = await listResponse(r);
  }
  const matches = orders.filter((o) => o.orderNumber === number);
  expect(matches).toHaveLength(1);
  const listed = matches[0];
  const cell = m.getByRole("cell", { name: number, exact: true });
  await expect(cell).toHaveCount(1);
  const [response] = await Promise.all([
    p.waitForResponse((r) => isGet(r, `/api/proxy/orders/${listed.id}`)),
    cell.click(),
  ]);
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.success).toBe(true);
  const order = body.data as Order;
  expect(order.id).toBe(listed.id);
  expect(order.orderNumber).toBe(number);
  await expect(m.getByRole("searchbox")).toBeHidden();
  await expect(text(m, number)).toBeVisible();
  await expect(text(m, "Order Items")).toBeVisible();
  console.log(
    "DETAIL:",
    JSON.stringify({
      id: order.id,
      number,
      status: order.status,
      type: order.orderType,
      lines: order.lines.length,
    }),
  );
  return { m, order, listed };
}
async function header(m: Locator, o: Order) {
  for (const v of [
    "Order Info",
    "Order Number",
    o.orderNumber,
    pretty(o.orderType),
    o.warehouse.name,
    delivery(o),
  ])
    await expect(text(m, v)).toBeVisible();
  await expect(m).toContainText(pretty(o.status));
}
async function items(m: Locator, o: Order) {
  const table = m
    .getByRole("table")
    .filter({
      has: m.page().getByRole("columnheader", { name: "Product", exact: true }),
    })
    .filter({ visible: true });
  console.log(
    "ORDER ITEMS API:",
    JSON.stringify(
      o.lines.map((l) => ({
        product: l.product.name,
        ordered: l.qtyOrdered,
        delivered: l.qtyDelivered,
        uom: l.uom.name,
        assets: l.deliveredCylinders?.map((a) => ({
          barcode: a.barcode,
          serialNumber: a.serialNumber,
          status: a.orderAssetStatus,
        })),
      })),
    ),
  );
  console.log(
    "VISIBLE TABLES:",
    await m.getByRole("table").filter({ visible: true }).count(),
  );
  await expect(table).toHaveCount(1);
  for (const h of ["Product", "Ordered", "Delivered", "UOM"])
    await expect(
      table.getByRole("columnheader", { name: h, exact: true }),
    ).toBeVisible();
  // Match direct four-cell product rows, excluding nested asset containers.
  const actual = await table.evaluate((t) =>
    Array.from(t.querySelectorAll(":scope > tbody > tr"))
      .map((r) =>
        Array.from(r.children)
          .filter((c) => c.tagName === "TD")
          .map((c) => c.textContent?.trim() ?? ""),
      )
      .filter((c) => c.length === 4)
      .map((c) => [c[0], Number(c[1]), Number(c[2]), c[3]]),
  );
  const expected = o.lines.map((l) => [
    l.product.name,
    Number(l.qtyOrdered),
    Number(l.qtyDelivered),
    l.uom.name,
  ]);
  console.log("ORDER ITEMS UI:", JSON.stringify(actual));
  expect(actual.map((v) => JSON.stringify(v)).sort()).toEqual(
    expected.map((v) => JSON.stringify(v)).sort(),
  );
  for (const l of o.lines)
    for (const a of l.deliveredCylinders ?? []) {
      const row = m
        .getByRole("row")
        .filter({
          has: m.page().getByRole("cell", { name: a.barcode, exact: true }),
        })
        .filter({
          has: m
            .page()
            .getByRole("cell", { name: a.serialNumber, exact: true }),
        })
        .filter({ visible: true });
      // Outer product table rows may also contain the nested row; select the actual three-cell row.
      const exact = row.filter({ hasNot: m.page().getByRole("table") });
      await expect(exact).toHaveCount(1);
      await expect(
        exact.getByRole("cell", {
          name: pretty(a.orderAssetStatus),
          exact: true,
        }),
      ).toBeVisible();
    }
}
async function safe(p: Page, run: () => Promise<void>) {
  const writes = await protectAssetEditRequests(p);
  try {
    await run();
  } finally {
    const unexpected = writes.filter(
      (w) =>
        !(
          w.origin === "https://events.mapbox.com" &&
          w.endpoint === "/events/v2" &&
          w.method === "POST"
        ),
    );
    console.log(
      "BLOCKED MAPBOX TELEMETRY:",
      writes.length - unexpected.length,
      "UNEXPECTED WRITES:",
      JSON.stringify(unexpected),
    );
    expect(unexpected).toHaveLength(0);
  }
}
const OPEN = "S201752",
  INTER = "ML/INT/01889",
  PO = "P735458",
  PICKUP = "S201751",
  TRANSIT = "HOU/INT/00611";
test("Admin - ORD-11 - Detail navigation and Back", async ({ page: p }) =>
  safe(p, async () => {
    const { m, order } = await openDetail(p, OPEN);
    expect(new URL(p.url()).searchParams.get("orderNo")).toBe(String(order.id));
    await btn(m, "Back").click();
    await expect(m.getByRole("searchbox")).toBeVisible();
    await expect(btn(m, "Back")).toBeHidden();
  }));
test("Admin - ORD-12 - Header API consistency", async ({ page: p }) =>
  safe(p, async () => {
    const { m, order, listed } = await openDetail(p, OPEN);
    expect(order.status).toBe(listed.status);
    expect(order.orderType).toBe(listed.orderType);
    expect(order.warehouse).toEqual(listed.warehouse);
    expect(order.deliveryType).toBe(listed.deliveryType);
    await header(m, order);
  }));
test("Admin - ORD-13 - Customer Order details", async ({ page: p }) =>
  safe(p, async () => {
    const { m, order } = await openDetail(p, OPEN);
    expect(order.orderType).toBe("customer_order");
    expect(order.customer).not.toBeNull();
    await expect(text(m, order.customer!.name)).toBeVisible();
    for (const l of [
      "Customer & Delivery",
      "Contact Person",
      "Contact Phone",
      "Shipping Address",
    ])
      await expect(text(m, l)).toBeVisible();
    expect(order.shippingAddress).not.toBeNull();
    if (order.shippingAddress?.street)
      await expect(
        m
          .getByText(order.shippingAddress.street, { exact: false })
          .filter({ visible: true })
          .first(),
      ).toBeVisible();
  }));
test("Admin - ORD-14 - Inter Branch locations", async ({ page: p }) =>
  safe(p, async () => {
    const { m, order } = await openDetail(p, INTER);
    expect(order.orderType).toBe("inter_branch");
    expect(order.sourceLocation).not.toBeNull();
    expect(order.destinationLocation).not.toBeNull();
    for (const v of [
      "Source Location",
      "Destination Location",
      order.sourceLocation!.name,
      order.destinationLocation!.name,
    ])
      await expect(text(m, v)).toBeVisible();
  }));
test("Admin - ORD-15 - PO Refilling details", async ({ page: p }) =>
  safe(p, async () => {
    const { m, order } = await openDetail(p, PO);
    expect(order.orderType).toBe("po_refilling");
    await header(m, order);
    await expect(text(m, order.customer!.name)).toBeVisible();
    await items(m, order);
  }));
test("Admin - ORD-16 - Self Pickup details", async ({ page: p }) =>
  safe(p, async () => {
    const { m, order } = await openDetail(p, PICKUP);
    expect(order.deliveryType).toBe("SELF_PICKUP");
    await expect(text(m, "Self Pickup")).toBeVisible();
    expect(order.truck_details).toBeNull();
    await expect(btn(m, "View Manifest PDF")).toBeHidden();
    await items(m, order);
  }));
test("Admin - ORD-17 - Doorstep Delivery details", async ({ page: p }) =>
  safe(p, async () => {
    const { m, order } = await openDetail(p, OPEN);
    expect(order.deliveryType).toBe("DOORSTEP_DELIVERY");
    expect(order.status).toBe("OPEN");
    await expect(text(m, "Doorstep Delivery")).toBeVisible();
    await expect(btn(m, "Edit Order")).toBeEnabled();
    await expect(btn(m, "Mark Delivery Failed")).toBeHidden();
  }));
test("Admin - ORD-18 - Delivered proof and actions", async ({ page: p }) =>
  safe(p, async () => {
    const { m, order } = await openDetail(p, INTER);
    expect(order.status).toBe("DELIVERED");
    const v = order.deliveryVerification;
    expect(v).not.toBeNull();
    await expect(btn(m, "Edit Order")).toBeHidden();
    await expect(btn(m, "Mark Delivery Failed")).toBeHidden();
    for (const t of [
      "Delivery Verification",
      "Proof of Delivery",
      v!.acceptedBy,
      `${v!.deliveredBy.firstName} ${v!.deliveredBy.lastName}`,
    ])
      await expect(text(m, t)).toBeVisible();
    if (v!.signatureImageUrl)
      await expect(
        m.getByRole("link", { name: "Signature", exact: true }),
      ).toHaveAttribute("href", v!.signatureImageUrl);
    expect(v!.deliveryImageUrls.length).toBeGreaterThan(0);
    for (const [i, url] of v!.deliveryImageUrls.entries())
      await expect(
        m.getByRole("link", { name: `Delivery photo ${i + 1}`, exact: true }),
      ).toHaveAttribute("href", url);
  }));
test("Admin - ORD-19 - Out For Delivery actions", async ({ page: p }) =>
  safe(p, async () => {
    const { m, order } = await openDetail(p, TRANSIT);
    expect(order.status).toBe("OUT_FOR_DELIVERY");
    await header(m, order);
    await expect(btn(m, "Edit Order")).toBeEnabled();
    await expect(btn(m, "Mark Delivery Failed")).toBeEnabled();
  }));
test("Admin - ORD-20 - Partial Delivered detail consistency", async ({
  page: p,
}) =>
  safe(p, async () => {
    const { m, order, listed } = await openDetail(p, "", true);
    expect(order.status).toBe("PARTIAL_DELIVERED");
    expect(listed.status).toBe(order.status);
    const ordered = order.lines.reduce((n, l) => n + Number(l.qtyOrdered), 0);
    const delivered = order.lines.reduce(
      (n, l) => n + Number(l.qtyDelivered),
      0,
    );
    expect(delivered).toBeGreaterThan(0);
    expect(delivered).toBeLessThan(ordered);
    console.log("PARTIAL DETAIL:", await m.ariaSnapshot());
    await items(m, order);
  }));
test("Admin - ORD-21 - Product and delivered asset quantities", async ({
  page: p,
}) =>
  safe(p, async () => {
    const { m, order, listed } = await openDetail(p, PICKUP);
    await items(m, order);
    const total = order.lines.reduce((n, l) => n + Number(l.qtyDelivered), 0);
    expect(total).toBe(listed.deliveryProgress.qtyDelivered);
    expect(order.lines.reduce((n, l) => n + Number(l.qtyOrdered), 0)).toBe(
      listed.deliveryProgress.qtyOrdered,
    );
    expect(order.lines.flatMap((l) => l.deliveredCylinders ?? []).length).toBe(
      total,
    );
    expect(order.deliveryVerification?.deliveredAssetCount).toBe(total);
  }));
test("Admin - ORD-22 - Truck driver and manifest", async ({ page: p }) =>
  safe(p, async () => {
    const { m, order } = await openDetail(p, TRANSIT);
    expect(order.truck_details).not.toBeNull();
    expect(order.manifest).not.toBeNull();
    for (const v of [
      "Truck Manifest",
      "Manifest Number",
      order.manifest!.manifestNumber,
      order.truck_details!.truckNumber,
      `${order.truck_details!.truckNumber} / ${order.truck_details!.driverName}`,
    ])
      await expect(text(m, v)).toBeVisible();
    expect(order.manifest!.pdfUrl).toMatch(/^https:\/\//);
    await expect(btn(m, "View Manifest PDF")).toBeEnabled();
  }));
