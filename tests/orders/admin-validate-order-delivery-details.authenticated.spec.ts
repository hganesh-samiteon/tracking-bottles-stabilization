import { test, expect} from "@playwright/test";
import { INTER, OPEN, PO, PICKUP, TRANSIT, btn, header, items, openDetail, safe, text } from "../../helpers/order-details.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(120000);


/**
 * Test ID: ORD-13
 * Role: Admin
 * Module: Orders
 * Objective: Verify Customer Order details and customer/shipping information.
 * Steps: Open a Customer Order and inspect the detail header and shipping fields.
 * Expected Result: Customer and shipping values match the API and UI context.
 * Data Safety: Read-only; no order mutation.
 * Known Defect: None identified
 */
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

/**
 * Test ID: ORD-14
 * Role: Admin
 * Module: Orders
 * Objective: Verify Inter-Branch order location details.
 * Steps: Open an Inter-Branch order and inspect source/destination locations.
 * Expected Result: The source and destination locations match the detail response.
 * Data Safety: Read-only; no order mutation.
 * Known Defect: None identified
 */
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

/**
 * Test ID: ORD-15
 * Role: Admin
 * Module: Orders
 * Objective: Verify PO Refilling order details.
 * Steps: Open the PO Refilling fixture and inspect its order/type/location fields.
 * Expected Result: The PO Refilling details match the API response.
 * Data Safety: Read-only; no order mutation.
 * Known Defect: None identified
 */
test("Admin - ORD-15 - PO Refilling details", async ({ page: p }) =>
  safe(p, async () => {
    const { m, order } = await openDetail(p, PO);
    expect(order.orderType).toBe("po_refilling");
    await header(m, order);
    await expect(text(m, order.customer!.name)).toBeVisible();
    await items(m, order);
  }));

/**
 * Test ID: ORD-16
 * Role: Admin
 * Module: Orders
 * Objective: Verify Self Pickup order details.
 * Steps: Open a Self Pickup order and inspect customer/location/delivery fields.
 * Expected Result: The UI identifies the order as Self Pickup and matches API values.
 * Data Safety: Read-only; no order mutation.
 * Known Defect: None identified
 */
test("Admin - ORD-16 - Self Pickup details", async ({ page: p }) =>
  safe(p, async () => {
    const { m, order } = await openDetail(p, PICKUP);
    expect(order.deliveryType).toBe("SELF_PICKUP");
    await expect(text(m, "Self Pickup")).toBeVisible();
    expect(order.truck_details).toBeNull();
    await expect(btn(m, "View Manifest PDF")).toBeHidden();
    await items(m, order);
  }));

/**
 * Test ID: ORD-17
 * Role: Admin
 * Module: Orders
 * Objective: Verify Doorstep Delivery order details.
 * Steps: Open a Doorstep Delivery order and inspect shipping/delivery fields.
 * Expected Result: Doorstep Delivery values match the detail API.
 * Data Safety: Read-only; no order mutation.
 * Known Defect: None identified
 */
test("Admin - ORD-17 - Doorstep Delivery details", async ({ page: p }) =>
  safe(p, async () => {
    const { m, order } = await openDetail(p, OPEN);
    expect(order.deliveryType).toBe("DOORSTEP_DELIVERY");
    expect(order.status).toBe("OPEN");
    await expect(text(m, "Doorstep Delivery")).toBeVisible();
    await expect(btn(m, "Edit Order")).toBeEnabled();
    await expect(btn(m, "Mark Delivery Failed")).toBeHidden();
  }));

/**
 * Test ID: ORD-18
 * Role: Admin
 * Module: Orders
 * Objective: Verify delivered proof and conditional actions.
 * Steps: Open a delivered order and inspect delivery proof/action controls.
 * Expected Result: Available proof and action content match the delivered API state.
 * Data Safety: Read-only; no order mutation.
 * Known Defect: None identified
 */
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

/**
 * Test ID: ORD-19
 * Role: Admin
 * Module: Orders
 * Objective: Verify Out For Delivery actions and conditional fields.
 * Steps: Open an Out For Delivery order and inspect available actions.
 * Expected Result: Only the actions appropriate to the status are visible and API values remain consistent.
 * Data Safety: Read-only; no order mutation.
 * Known Defect: None identified
 */
test("Admin - ORD-19 - Out For Delivery actions", async ({ page: p }) =>
  safe(p, async () => {
    const { m, order } = await openDetail(p, TRANSIT);
    expect(order.status).toBe("OUT_FOR_DELIVERY");
    await header(m, order);
    await expect(btn(m, "Edit Order")).toBeEnabled();
    await expect(btn(m, "Mark Delivery Failed")).toBeEnabled();
  }));

/**
 * Test ID: ORD-20
 * Role: Admin
 * Module: Orders
 * Objective: Verify Partial Delivered detail consistency.
 * Steps: Filter to a Partial Delivered order and compare detail fields and progress.
 * Expected Result: The detail response and displayed progress match the partial-delivery state.
 * Data Safety: Read-only; no order mutation.
 * Known Defect: None identified
 */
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
