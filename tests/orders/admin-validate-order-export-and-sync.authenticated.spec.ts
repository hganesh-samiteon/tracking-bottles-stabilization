import { test, expect} from "@playwright/test";
import { btn, main, openList, safe } from "../../helpers/order-actions.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(180000);


/**
 * Test ID: ORD-35
 * Role: Admin
 * Module: Orders
 * Objective: Verify Order export confirmation/count and workbook download behavior.
 * Steps: Open export and inspect confirmation/count and downloadable workbook.
 * Expected Result: The expected export confirmation/workbook behavior is validated without other writes.
 * Data Safety: Read-only export; no order mutation.
 * Known Defect: None identified
 */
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

/**
 * Test ID: ORD-36
 * Role: Admin
 * Module: Orders
 * Objective: Verify Sync Orders availability without triggering synchronization.
 * Steps: Inspect the Sync Orders control and confirm synchronization is not triggered.
 * Expected Result: The control remains limited to its verified availability state with no external sync write.
 * Data Safety: No synchronization request is allowed.
 * Known Defect: None identified
 */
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
