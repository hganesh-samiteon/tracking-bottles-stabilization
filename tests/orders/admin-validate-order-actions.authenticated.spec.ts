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
  contactDetails?: string | null;
  assetSummary: { qtyOrdered: number } | null;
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
async function openList(p: Page, onTotal?: (total: number) => void) {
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
  if (onTotal) onTotal((await r.json()).data.pagination.total);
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

type Write = Awaited<ReturnType<typeof protectAssetEditRequests>>[number];
const businessWrites = (writes: Write[]) =>
  writes.filter(
    (w) =>
      !(
        w.origin === "https://events.mapbox.com" &&
        w.endpoint === "/events/v2" &&
        w.method === "POST"
      ),
  );
async function safe(
  p: Page,
  run: (writes: Write[]) => Promise<void>,
  expectedWrites = 0,
) {
  const writes = await protectAssetEditRequests(p);
  try {
    await run(writes);
  } catch (e) {
    console.log(
      "FAILURE SCREEN:",
      await p
        .locator("body")
        .ariaSnapshot()
        .catch(() => ""),
    );
    throw e;
  } finally {
    const actual = businessWrites(writes);
    console.log("BLOCKED MAPBOX TELEMETRY:", writes.length - actual.length);
    console.log("BLOCKED APPLICATION WRITES:", JSON.stringify(actual, null, 2));
    expect.soft(actual).toHaveLength(expectedWrites);
  }
}
async function edit(p: Page, number = "S201752", partial = false) {
  const { m, order } = await openDetail(p, number, partial);
  await btn(m, "Edit Order").click();
  await expect
    .poll(() => new URL(p.url()).searchParams.get("scheduleOrderNo"))
    .toBe(String(order.id));
  await expect(
    m.getByRole("heading", {
      name: `Edit Order ${order.orderNumber}`,
      exact: true,
    }),
  ).toBeVisible({ timeout: 25000 });
  await expect(text(m, "Scheduling Details")).toBeVisible();
  return { m, order };
}
async function pickup(p: Page, m: Locator) {
  const combo = m.getByRole("combobox").filter({ visible: true });
  await expect(combo).toHaveCount(1);
  await combo.click();
  await p.getByRole("option", { name: "Self Pickup", exact: true }).click();
  await expect(combo).toContainText("Self Pickup");
}
async function calendar(p: Page, m: Locator) {
  await btn(m, "Pick a date").click();
  const grid = p.getByRole("grid").filter({ visible: true });
  await expect(grid).toHaveCount(1);
  await expect(grid).toBeVisible();
  return grid;
}
async function selectToday(p: Page, m: Locator) {
  const grid = await calendar(p, m);
  const today = grid.getByRole("button", { name: /^Today,/ });
  await expect(today).toHaveCount(1);
  await expect(today).toBeEnabled();
  const name =
    (await today.getAttribute("aria-label")) ?? (await today.innerText());
  console.log("SELECTED PLANNED DATE:", name);
  await today.click();
  await expect(grid).toBeHidden();
  await expect(btn(m, "Pick a date")).toBeHidden();
  await expect(btn(m, "Update Scheduling Details")).toBeEnabled();
}
async function contact(m: Locator) {
  await btn(m, "Edit Point of Contact").click();
  const input = m.getByPlaceholder("Enter Point of Contact", { exact: true });
  await expect(input).toBeVisible();
  return input;
}
async function failure(p: Page) {
  const { m, order } = await openDetail(p, "HOU/INT/00611");
  expect(order.status).toBe("OUT_FOR_DELIVERY");
  await btn(m, "Mark Delivery Failed").click();
  const d = p.getByRole("dialog", {
    name: "Mark Delivery Failed",
    exact: true,
  });
  await expect(d).toBeVisible();
  const input = d.getByRole("textbox");
  const save = btn(d, "Mark Delivery Failed");
  return { d, input, save, order };
}
async function capture(
  writes: Write[],
  action: () => Promise<void>,
  order: Order,
  expectedValue?: string,
) {
  const before = businessWrites(writes).length;
  await action();
  await expect
    .poll(() => businessWrites(writes).length, { timeout: 10000 })
    .toBe(before + 1);
  const w = businessWrites(writes)[before];
  expect(w.origin).toBe(origin);
  expect(["POST", "PATCH", "PUT"]).toContain(w.method);
  expect(w.endpoint).toMatch(/^\/api\/proxy\/orders(?:\/|$)/);
  const payload = JSON.stringify(w.payload) ?? "";
  expect(
    w.endpoint.split("/").includes(String(order.id)) ||
      payload.includes(String(order.id)),
    "Request must identify selected order",
  ).toBe(true);
  if (expectedValue !== undefined) expect(payload).toContain(expectedValue);
  console.log("INTERCEPTED CONTRACT:", JSON.stringify(w));
  return w;
}
test("Admin - ORD-23 - Open edit navigation", async ({ page: p }) =>
  safe(p, async () => {
    const { m, order } = await edit(p);
    expect(order.status).toBe("OPEN");
    await expect(btn(m, "Back")).toBeVisible();
    await expect(btn(m, "Save Scheduling Details")).toBeVisible();
  }));
test("Admin - ORD-24 - Edit defaults and API consistency", async ({
  page: p,
}) =>
  safe(p, async () => {
    const { m, order } = await edit(p);
    expect(order.status).toBe("OPEN");
    expect(order.plannedDate).toBeNull();
    await expect(text(m, order.customer!.name)).toBeVisible();
    await expect(text(m, order.warehouse.name)).toBeVisible();
    const qty =
      order.assetSummary?.qtyOrdered ??
      order.lines.reduce((sum, line) => sum + Number(line.qtyOrdered), 0);
    expect(Number.isFinite(qty)).toBe(true);
    console.log("ORDERED QUANTITY:", qty);
    await expect(text(m, `${qty} units`)).toBeVisible();
    await expect(m.getByRole("combobox")).toContainText(delivery(order));
    await expect(btn(m, "Pick a date")).toBeVisible();
    await expect(btn(m, "Save Scheduling Details")).toBeDisabled();
  }));
test("Admin - ORD-25 - Delivery type choices", async ({ page: p }) =>
  safe(p, async () => {
    const { m } = await edit(p);
    await m.getByRole("combobox").click();
    const options = p.getByRole("option").filter({ visible: true });
    await expect(options).toHaveText(["Doorstep Delivery", "Self Pickup"]);
    await p.getByRole("option", { name: "Self Pickup", exact: true }).click();
    await expect(m.getByRole("combobox")).toContainText("Self Pickup");
    await expect(btn(m, "Pick a date")).toBeVisible();
    await expect(btn(m, "Save Delivery Type")).toBeEnabled();
    await expect(btn(m, "Save Scheduling Details")).toBeHidden();
  }));
test("Admin - ORD-26 - Planned date calendar boundaries", async ({ page: p }) =>
  safe(p, async () => {
    const { m } = await edit(p);
    const grid = await calendar(p, m);
    await expect(grid.getByRole("button", { name: /^Today,/ })).toBeEnabled();
    await p
      .getByRole("button", { name: "Go to the Previous Month", exact: true })
      .click();
    const previous = grid.getByRole("button").filter({ visible: true });
    expect(await previous.count()).toBeGreaterThan(0);
    // Previous month may show trailing days from the current month.
    const title = (
      await p
        .getByRole("dialog", { name: "", exact: true })
        .getByRole("status")
        .filter({ visible: true })
        .innerText()
    ).trim();
    const month = title.split(" ")[0];
    const names = await previous.evaluateAll((els) =>
      els.map((e) => ({
        label: e.getAttribute("aria-label") ?? "",
        disabled: e.matches(':disabled,[aria-disabled="true"]'),
      })),
    );
    console.log("PREVIOUS MONTH:", title, JSON.stringify(names));
    const days = names.filter((n) => n.label.includes(month + " "));
    expect(month).not.toBe("");
    expect(days.length).toBeGreaterThan(0);
    expect(days.every((n) => n.disabled)).toBe(true);
    await p
      .getByRole("button", { name: "Go to the Next Month", exact: true })
      .click();
    await grid.getByRole("button", { name: /^Today,/ }).click();
    await expect(btn(m, "Save Scheduling Details")).toBeEnabled();
  }));
test("Admin - ORD-27 - Open scheduling controls and contact limit", async ({
  page: p,
}) =>
  safe(p, async () => {
    const { m } = await edit(p);
    await expect(m.getByRole("combobox")).toBeEnabled();
    await expect(btn(m, "Pick a date")).toBeEnabled();
    const input = await contact(m);
    await expect(input).toHaveAttribute("maxlength", "250");
    await input.fill("A".repeat(251));
    await expect(input).toHaveValue("A".repeat(250));
    await expect(text(m, "250/250")).toBeVisible();
  }));
async function restricted(p: Page, partial: boolean) {
  const { m, order } = await edit(p, partial ? "" : "HOU/INT/00611", partial);
  expect(order.status).toBe(partial ? "PARTIAL_DELIVERED" : "OUT_FOR_DELIVERY");
  await expect(m.getByRole("combobox").filter({ visible: true })).toHaveCount(
    0,
  );
  await expect(btn(m, "Pick a date")).toBeHidden();
  await expect(btn(m, "Save Scheduling Details")).toBeHidden();
  await expect(btn(m, "Edit Point of Contact")).toBeEnabled();
  if (!partial && order.truck_details && order.manifest) {
    await expect(
      m.getByRole("cell", {
        name: order.truck_details.truckNumber,
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      m.getByRole("link", { name: order.manifest.manifestNumber, exact: true }),
    ).toHaveAttribute("href", order.manifest.pdfUrl);
  }
  await contact(m);
}
test("Admin - ORD-28 - Out For Delivery scheduling restrictions", async ({
  page: p,
}) => safe(p, () => restricted(p, false)));
test("Admin - ORD-29 - Partial Delivered scheduling restrictions", async ({
  page: p,
}) => safe(p, () => restricted(p, true)));
test("Admin - ORD-30 - Cancel scheduling and restore defaults", async ({
  page: p,
}) =>
  safe(p, async () => {
    const { m, order } = await edit(p);
    await pickup(p, m);
    await selectToday(p, m);
    await btn(m, "Cancel").click();
    // Reopen from the known detail URL; no submission is permitted.
    const url = new URL(p.url());
    url.searchParams.set("view", "Order List");
    url.searchParams.set("section", "Orders");
    url.searchParams.set("orderNo", String(order.id));
    url.searchParams.delete("scheduleOrderNo");
    await p.goto(url.toString());
    await expect(btn(m, "Edit Order")).toBeVisible({ timeout: 20000 });
    await btn(m, "Edit Order").click();
    await expect(
      m.getByRole("heading", {
        name: `Edit Order ${order.orderNumber}`,
        exact: true,
      }),
    ).toBeVisible({ timeout: 20000 });
    await expect(m.getByRole("combobox")).toContainText(delivery(order));
    await expect(btn(m, "Pick a date")).toBeVisible();
    await expect(btn(m, "Save Scheduling Details")).toBeDisabled();
  }));
test("Admin - ORD-31 - Scheduling and contact intercepted payloads", async ({
  page: p,
}) =>
  safe(
    p,
    async (writes) => {
      const { m, order } = await edit(p);
      await pickup(p, m);
      await selectToday(p, m);
      const selectedDate = await p.evaluate(() => {
        const now = new Date();
        return [
          now.getFullYear(),
          String(now.getMonth() + 1).padStart(2, "0"),
          String(now.getDate()).padStart(2, "0"),
        ].join("-");
      });
      const w = await capture(
        writes,
        () => btn(m, "Update Scheduling Details").click(),
        order,
      );
      expect(w.method).toBe("PATCH");
      expect(w.endpoint).toBe(`/api/proxy/orders/${order.id}/dispatch-details`);
      expect(w.payload).toMatchObject({
        isPickupOrder: true,
        plannedDate: expect.any(String),
      });
      const plannedDate = (w.payload as { plannedDate: string }).plannedDate;
      expect(Number.isFinite(Date.parse(plannedDate))).toBe(true);
      const payloadDate = await p.evaluate((iso) => {
        const date = new Date(iso);
        return [
          date.getFullYear(),
          String(date.getMonth() + 1).padStart(2, "0"),
          String(date.getDate()).padStart(2, "0"),
        ].join("-");
      }, plannedDate);
      expect(payloadDate).toBe(selectedDate);
      console.log("SCHEDULING DATE VALIDATED:", selectedDate, plannedDate);
      // Reload original detail and capture the independent contact update.
      const url = new URL(p.url());
      url.searchParams.set("view", "Order List");
      url.searchParams.set("section", "Orders");
      url.searchParams.set("orderNo", String(order.id));
      url.searchParams.delete("scheduleOrderNo");
      await p.goto(url.toString());
      await btn(m, "Edit Order").click({ timeout: 20000 });
      await expect(
        m.getByRole("heading", {
          name: `Edit Order ${order.orderNumber}`,
          exact: true,
        }),
      ).toBeVisible({ timeout: 20000 });
      const input = await contact(m);
      const value = `AUTO-POC-${Date.now()}`;
      await input.fill(value);
      await capture(
        writes,
        () => btn(m, "Save Point of Contact").click(),
        order,
        value,
      );
    },
    2,
  ));
test("Admin - ORD-32 - Delivery failure dialog and cancel", async ({
  page: p,
}) =>
  safe(p, async () => {
    const { d, input, save, order } = await failure(p);
    await expect(d).toContainText(order.orderNumber);
    await expect(d).toContainText(order.truck_details!.truckNumber);
    await expect(input).toHaveValue("");
    await expect(save).toBeDisabled();
    await input.fill("Automation cancellation");
    await btn(d, "Cancel").click();
    await expect(d).toBeHidden();
    await btn(main(p), "Mark Delivery Failed").click();
    await expect(input).toHaveValue("");
    await expect(save).toBeDisabled();
    await btn(d, "Close").click();
    await expect(d).toBeHidden();
  }));
test("Admin - ORD-33 - Failure reason required and maximum length", async ({
  page: p,
}) =>
  safe(p, async () => {
    const { d, input, save } = await failure(p);
    await expect(input).toHaveAttribute("maxlength", "500");
    await expect(save).toBeDisabled();
    await input.fill("   ");
    await expect(save).toBeDisabled();
    await input.fill("A".repeat(501));
    await expect(input).toHaveValue("A".repeat(500));
    await expect(d.getByText("500/500", { exact: true })).toBeVisible();
    await expect(save).toBeEnabled();
    await input.clear();
    await expect(save).toBeDisabled();
  }));
test("Admin - ORD-34 - Delivery failure intercepted request", async ({
  page: p,
}) =>
  safe(
    p,
    async (writes) => {
      const { input, save, order } = await failure(p);
      const reason = `AUTO-FAILURE-${Date.now()}`;
      await input.fill(reason);
      await expect(save).toBeEnabled();
      await capture(writes, () => save.click(), order, reason);
    },
    1,
  ));
test("Admin - ORD-35 - Export confirmation count and download", async ({
  page: p,
}) =>
  safe(p, async () => {
    let total = 0;
    await openList(p, (n) => (total = n));
    expect(total).toBeGreaterThan(0);
    const m = main(p);
    const d = p.getByRole("dialog", { name: "Export data", exact: true });
    await btn(m, "Export").click();
    await expect(d).toContainText(`export ${total} orders`);
    await btn(d, "Cancel").click();
    await expect(d).toBeHidden();
    await btn(m, "Export").click();
    await expect(d).toBeVisible();
    const [download] = await Promise.all([
      p.waitForEvent("download", { timeout: 30000 }),
      btn(d, "Export").click(),
    ]);
    expect(await download.failure()).toBeNull();
    const stream = await download.createReadStream();
    expect(stream).not.toBeNull();
    let size = 0;
    for await (const chunk of stream!) size += chunk.length;
    expect(size).toBeGreaterThan(0);
    console.log("ORDER EXPORT:", download.suggestedFilename(), size, "bytes");
  }));
test("Admin - ORD-36 - Sync Orders control availability (no sync)", async ({
  page: p,
}) =>
  safe(p, async () => {
    await openList(p);
    const sync = btn(main(p), "Sync Orders");
    await expect(sync).toBeVisible();
    await expect(sync).toBeEnabled();
    await expect(sync).toHaveAttribute("type", "button");
    // Actual sync can modify external data; do not click without verified contract.
    console.log("SYNC CONTROL:", await sync.evaluate((e) => e.outerHTML));
  }));
