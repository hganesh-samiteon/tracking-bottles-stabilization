import { test, expect} from "@playwright/test";
import { btn, capture, failure, main, safe } from "../../helpers/order-actions.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(180000);


/**
 * Test ID: ORD-32
 * Role: Admin
 * Module: Orders
 * Objective: Verify Delivery Failed dialog and cancel safety.
 * Steps: Open the Delivery Failed dialog and cancel.
 * Expected Result: The dialog opens and cancellation sends no application write.
 * Data Safety: Cancelled mutation; no Delivery Failed status is persisted.
 * Known Defect: None identified
 */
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

/**
 * Test ID: ORD-33
 * Role: Admin
 * Module: Orders
 * Objective: Verify failure reason requiredness and maximum length.
 * Steps: Enter missing/oversized failure reasons and inspect validation.
 * Expected Result: Invalid reasons are rejected and no request is submitted.
 * Data Safety: Intercepted mutation; no delivery-failure state is persisted.
 * Known Defect: None identified
 */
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

/**
 * Test ID: ORD-34
 * Role: Admin
 * Module: Orders
 * Objective: Verify the intercepted Delivery Failed request payload.
 * Steps: Submit a valid failure reason and capture the request.
 * Expected Result: The payload matches the selected reason/order and no persistent status change occurs.
 * Data Safety: Blocked mutation; no order is marked Delivery Failed.
 * Known Defect: None identified
 */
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
