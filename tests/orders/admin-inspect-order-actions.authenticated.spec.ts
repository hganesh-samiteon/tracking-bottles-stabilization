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
test.setTimeout(180000);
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

async function snapshot(p: Page, label: string) {
  console.log("SCREEN", label, p.url(), await p.locator("body").ariaSnapshot());
  console.log(
    "VISIBLE CONTROLS:",
    JSON.stringify(
      await p
        .locator(
          'button:visible,input:visible,textarea:visible,select:visible,[role="combobox"]:visible',
        )
        .evaluateAll((els) =>
          els.map((e) => ({
            tag: e.tagName,
            text: e.textContent?.trim(),
            role: e.getAttribute("role"),
            ariaLabel: e.getAttribute("aria-label"),
            placeholder: e.getAttribute("placeholder"),
            disabled: e.matches(':disabled,[aria-disabled="true"]'),
            maxLength: e.getAttribute("maxlength"),
            value:
              e instanceof HTMLInputElement || e instanceof HTMLTextAreaElement
                ? e.value
                : undefined,
          })),
        ),
      null,
      2,
    ),
  );
  await test.info().attach(label, {
    body: await p.screenshot({ fullPage: true }),
    contentType: "image/png",
  });
}
async function guarded(p: Page, run: () => Promise<void>) {
  const writes = await protectAssetEditRequests(p);
  const pending: Promise<void>[] = [];
  const listener = (r: Response) => {
    const u = new URL(r.url());
    if (
      u.origin !== origin ||
      !u.pathname.startsWith("/api/proxy/") ||
      r.request().method() !== "GET"
    )
      return;
    pending.push(
      (async () => {
        console.log("GET", r.status(), u.pathname + u.search);
        if (/^\/api\/proxy\/orders\/\d+$/.test(u.pathname)) {
          const b = await r.json().catch(() => null);
          console.log("ORDER DETAIL API", JSON.stringify(b));
        }
      })(),
    );
  };
  p.on("response", listener);
  try {
    await run();
  } finally {
    p.off("response", listener);
    await Promise.allSettled(pending);
    const unexpected = writes.filter(
      (w) =>
        !(
          w.origin === "https://events.mapbox.com" &&
          w.endpoint === "/events/v2" &&
          w.method === "POST"
        ),
    );
    console.log("BLOCKED MAPBOX TELEMETRY:", writes.length - unexpected.length);
    console.log("UNEXPECTED WRITES:", JSON.stringify(unexpected, null, 2));
    expect(unexpected).toHaveLength(0);
  }
}
async function edit(p: Page, number: string, partial = false) {
  const { m, order } = await openDetail(p, number, partial);
  await btn(m, "Edit Order").click();
  await expect
    .poll(() => new URL(p.url()).searchParams.get("scheduleOrderNo"), {
      timeout: 10000,
    })
    .toBe(String(order.id));
  try {
    await expect(
      m.getByRole("heading", {
        name: `Edit Order ${order.orderNumber}`,
        exact: true,
      }),
    ).toBeVisible({ timeout: 25000 });
  } catch (e) {
    await snapshot(p, "edit-loading-timeout");
    throw e;
  }
  await snapshot(p, "edit-ready");
  return { m, order };
}

/**
 * Test ID: DIAG-01
 * Role: Admin
 * Module: Orders
 * Objective: Verify DIAG-01 - Out For Delivery edit loading using the explicit actions and assertions in this test.
 * Steps: Follow the DIAG-01 - Out For Delivery edit loading flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("DIAG-01 - Out For Delivery edit loading", async ({ page: p }) =>
  guarded(p, async () => {
    await edit(p, "HOU/INT/00611");
  }));
/**
 * Test ID: DIAG-02
 * Role: Admin
 * Module: Orders
 * Objective: Verify DIAG-02 - Partial Delivered edit using the explicit actions and assertions in this test.
 * Steps: Follow the DIAG-02 - Partial Delivered edit flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("DIAG-02 - Partial Delivered edit", async ({ page: p }) =>
  guarded(p, async () => {
    await edit(p, "", true);
  }));
/**
 * Test ID: DIAG-03
 * Role: Admin
 * Module: Orders
 * Objective: Verify DIAG-03 - Delivery failure dialog using the explicit actions and assertions in this test.
 * Steps: Follow the DIAG-03 - Delivery failure dialog flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("DIAG-03 - Delivery failure dialog", async ({ page: p }) =>
  guarded(p, async () => {
    const { m } = await openDetail(p, "HOU/INT/00611");
    await btn(m, "Mark Delivery Failed").click();
    await snapshot(p, "delivery-failure-initial");
    const d = p.getByRole("dialog").filter({ visible: true });
    await expect(d).toHaveCount(1, { timeout: 10000 });
    await snapshot(p, "delivery-failure-dialog");
    // No submission; context is discarded at end of test.
  }));
/**
 * Test ID: DIAG-04
 * Role: Admin
 * Module: Orders
 * Objective: Verify DIAG-04 - Export and Sync controls using the explicit actions and assertions in this test.
 * Steps: Follow the DIAG-04 - Export and Sync controls flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("DIAG-04 - Export and Sync controls", async ({ page: p }) =>
  guarded(p, async () => {
    await openList(p);
    console.log(
      "SYNC BUTTON:",
      await btn(main(p), "Sync Orders").evaluate((e) => e.outerHTML),
    );
    const downloads: string[] = [];
    p.on("download", (d) => downloads.push(d.suggestedFilename()));
    await btn(main(p), "Export").click();
    try {
      await expect
        .poll(
          async () =>
            downloads.length > 0 ||
            (await p.getByRole("dialog").filter({ visible: true }).count()) > 0,
          { timeout: 15000 },
        )
        .toBe(true);
    } finally {
      console.log("EXPORT DOWNLOADS:", JSON.stringify(downloads));
      await snapshot(p, "export-result");
    }
    // No confirmation or Sync click.
  }));
/**
 * Test ID: DIAG-05
 * Role: Admin
 * Module: Orders
 * Objective: Verify DIAG-05 - Planned Date calendar using the explicit actions and assertions in this test.
 * Steps: Follow the DIAG-05 - Planned Date calendar flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("DIAG-05 - Planned Date calendar", async ({ page: p }) =>
  guarded(p, async () => {
    const { m } = await edit(p, "S201752");
    await btn(m, "Pick a date").click();
    await snapshot(p, "planned-date-calendar");
    await expect(btn(m, "Pick a date")).toBeVisible();
    // No date selected and no save.
  }));
