import { test, expect, type Page} from "@playwright/test";
import { btn, calendar, capture, contact, delivery, edit, pickup, safe, selectToday, text } from "../../helpers/order-actions.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(180000);


/**
 * Test ID: ORD-23
 * Role: Admin
 * Module: Orders
 * Objective: Verify edit navigation for an open order.
 * Steps: Open an order's edit/scheduling view.
 * Expected Result: The scheduling controls and Back action are visible; no write is submitted.
 * Data Safety: Intercepted mutation protection remains active.
 * Known Defect: None identified
 */
test("Admin - ORD-23 - Open edit navigation", async ({ page: p }) =>
  safe(p, async () => {
    const { m, order } = await edit(p);
    expect(order.status).toBe("OPEN");
    await expect(btn(m, "Back")).toBeVisible();
    await expect(btn(m, "Save Scheduling Details")).toBeVisible();
  }));

/**
 * Test ID: ORD-24
 * Role: Admin
 * Module: Orders
 * Objective: Verify scheduling edit defaults and API consistency.
 * Steps: Open the scheduling view and compare form values with the order API.
 * Expected Result: Displayed scheduling values match the API defaults.
 * Data Safety: Read-only until Save is used; no persistent change.
 * Known Defect: None identified
 */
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

/**
 * Test ID: ORD-25
 * Role: Admin
 * Module: Orders
 * Objective: Verify available delivery type choices.
 * Steps: Open scheduling and inspect the delivery-type options.
 * Expected Result: Expected delivery choices are available for the order context.
 * Data Safety: Read-only; no delivery type is persisted.
 * Known Defect: None identified
 */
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

/**
 * Test ID: ORD-26
 * Role: Admin
 * Module: Orders
 * Objective: Verify planned-date calendar boundaries.
 * Steps: Open the scheduling calendar and inspect allowed date boundaries.
 * Expected Result: The calendar exposes expected boundary behavior without changing persisted scheduling.
 * Data Safety: Read-only/cancelled mutation.
 * Known Defect: None identified
 */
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

/**
 * Test ID: ORD-27
 * Role: Admin
 * Module: Orders
 * Objective: Verify scheduling controls and point-of-contact limits.
 * Steps: Open scheduling and inspect controls and contact limits.
 * Expected Result: Contact/scheduling controls show the expected limits; no write occurs.
 * Data Safety: Read-only/cancelled mutation.
 * Known Defect: None identified
 */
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

/**
 * Test ID: ORD-28
 * Role: Admin
 * Module: Orders
 * Objective: Verify Out For Delivery scheduling restrictions.
 * Steps: Open an Out For Delivery order and inspect scheduling controls.
 * Expected Result: Restricted scheduling behavior is enforced and no write is submitted.
 * Data Safety: Intercepted mutation protection remains active.
 * Known Defect: None identified
 */
test("Admin - ORD-28 - Out For Delivery scheduling restrictions", async ({
  page: p,
}) => safe(p, () => restricted(p, false)));

/**
 * Test ID: ORD-29
 * Role: Admin
 * Module: Orders
 * Objective: Verify Partial Delivered scheduling restrictions.
 * Steps: Open a Partial Delivered order and inspect scheduling controls.
 * Expected Result: Restricted scheduling behavior is enforced and no write is submitted.
 * Data Safety: Intercepted mutation protection remains active.
 * Known Defect: None identified
 */
test("Admin - ORD-29 - Partial Delivered scheduling restrictions", async ({
  page: p,
}) => safe(p, () => restricted(p, true)));

/**
 * Test ID: ORD-30
 * Role: Admin
 * Module: Orders
 * Objective: Verify cancellation restores scheduling defaults.
 * Steps: Change unsaved scheduling fields, cancel and reopen.
 * Expected Result: Unsaved changes are discarded and reopened defaults match the API.
 * Data Safety: Cancelled mutation; no scheduling change is persisted.
 * Known Defect: None identified
 */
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

/**
 * Test ID: ORD-31
 * Role: Admin
 * Module: Orders
 * Objective: Verify scheduling and point-of-contact intercepted payloads.
 * Steps: Submit scheduling/contact changes and capture intercepted requests.
 * Expected Result: Captured POST/PATCH/PUT payloads match the intended values and are not persisted.
 * Data Safety: Blocked mutation; no scheduling or contact change is persisted.
 * Known Defect: None identified
 */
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
