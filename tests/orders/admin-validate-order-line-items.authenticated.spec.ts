import { test, expect} from "@playwright/test";
import { PICKUP, TRANSIT, btn, items, openDetail, safe, text } from "../../helpers/order-details.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(120000);


/**
 * Test ID: ORD-21
 * Role: Admin
 * Module: Orders
 * Objective: Verify order product and delivered asset quantities.
 * Steps: Open an order and compare order-line quantities and delivered cylinders.
 * Expected Result: Ordered, delivered and delivered-cylinder values match API and table rendering.
 * Data Safety: Read-only; no order mutation.
 * Known Defect: None identified
 */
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

/**
 * Test ID: ORD-22
 * Role: Admin
 * Module: Orders
 * Objective: Verify truck, driver and manifest details.
 * Steps: Open an order and inspect truck, driver and manifest fields.
 * Expected Result: Truck, driver and manifest values match the detail API.
 * Data Safety: Read-only; no order mutation.
 * Known Defect: None identified
 */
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
