import { test, expect} from "@playwright/test";
import { OPEN, btn, header, openDetail, safe } from "../../helpers/order-details.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(120000);


/**
 * Test ID: ORD-11
 * Role: Admin
 * Module: Orders
 * Objective: Verify navigation from the Order List into an Order and back to the list.
 * Steps: Open the target order, verify its order number in the URL/details and use Back.
 * Expected Result: The detail view opens with the selected order and Back restores the Order List.
 * Data Safety: Read-only; no order mutation.
 * Known Defect: None identified
 */
test("Admin - ORD-11 - Detail navigation and Back", async ({ page: p }) =>
  safe(p, async () => {
    const { m, order } = await openDetail(p, OPEN);
    expect(new URL(p.url()).searchParams.get("orderNo")).toBe(String(order.id));
    await btn(m, "Back").click();
    await expect(m.getByRole("searchbox")).toBeVisible();
    await expect(btn(m, "Back")).toBeHidden();
  }));

/**
 * Test ID: ORD-12
 * Role: Admin
 * Module: Orders
 * Objective: Verify the displayed order header matches the Order API response.
 * Steps: Open order detail and compare header fields with the detail API.
 * Expected Result: The order number, type, warehouse, delivery label and status match API data.
 * Data Safety: Read-only; no order mutation.
 * Known Defect: None identified
 */
test("Admin - ORD-12 - Header API consistency", async ({ page: p }) =>
  safe(p, async () => {
    const { m, order, listed } = await openDetail(p, OPEN);
    expect(order.status).toBe(listed.status);
    expect(order.orderType).toBe(listed.orderType);
    expect(order.warehouse).toEqual(listed.warehouse);
    expect(order.deliveryType).toBe(listed.deliveryType);
    await header(m, order);
  }));
