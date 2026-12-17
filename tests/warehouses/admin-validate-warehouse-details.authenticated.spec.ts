import { test, expect} from "@playwright/test";
import { main, search, safe, validateRows, count, open, detail, field, address } from "../../helpers/warehouses.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(90000);

/**
 * Test ID: WH-11
 * Role: Admin
 * Module: Warehouses
 * Objective: Verify WH-11 - Details navigation and API consistency using the explicit actions and assertions in this test.
 * Steps: Follow the WH-11 - Details navigation and API consistency flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - WH-11 - Details navigation and API consistency", async ({
  page: p,
}) =>
  safe(p, async () => {
    const { w } = await detail(p);
    expect(new URL(p.url()).searchParams.get("warehouseId")).toBe(String(w.id));
    await expect(
      main(p).getByRole("button", { name: "Back", exact: true }),
    ).toBeVisible();
    await expect(search(p)).toBeHidden();
  }));

/**
 * Test ID: WH-12
 * Role: Admin
 * Module: Warehouses
 * Objective: Verify WH-12 - Warehouse identity and contact mapping using the explicit actions and assertions in this test.
 * Steps: Follow the WH-12 - Warehouse identity and contact mapping flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - WH-12 - Warehouse identity and contact mapping", async ({
  page: p,
}) =>
  safe(p, async () => {
    const { w } = await detail(p);
    await field(p, "Name", w.name);
    await field(p, "Code", w.code);
    await field(p, "Contact Name", w.address?.contactName || "—");
  }));

/**
 * Test ID: WH-13
 * Role: Admin
 * Module: Warehouses
 * Objective: Verify WH-13 - Standard address formatting using the explicit actions and assertions in this test.
 * Steps: Follow the WH-13 - Standard address formatting flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - WH-13 - Standard address formatting", async ({ page: p }) =>
  safe(p, async () => {
    const { w } = await detail(
      p,
      (x) => !!x.address?.street && !x.address.street2,
    );
    await address(p, w);
  }));

/**
 * Test ID: WH-14
 * Role: Admin
 * Module: Warehouses
 * Objective: Verify WH-14 - Secondary street address formatting using the explicit actions and assertions in this test.
 * Steps: Follow the WH-14 - Secondary street address formatting flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - WH-14 - Secondary street address formatting", async ({
  page: p,
}) =>
  safe(p, async () => {
    const { w } = await detail(p, (x) => !!x.address?.street2);
    await address(p, w);
    console.log("SECONDARY ADDRESS VERIFIED:", w.name);
  }));

/**
 * Test ID: WH-15
 * Role: Admin
 * Module: Warehouses
 * Objective: Verify WH-15 - Read-only list and detail controls using the explicit actions and assertions in this test.
 * Steps: Follow the WH-15 - Read-only list and detail controls flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - WH-15 - Read-only list and detail controls", async ({
  page: p,
}) =>
  safe(p, async () => {
    await open(p);
    await expect(
      main(p).getByRole("button", {
        name: /^(Add|Create|Edit|Delete|Remove)(\s|$)/i,
      }),
    ).toHaveCount(0);
    await expect(
      main(p).getByRole("button", { name: "Sync", exact: true }),
    ).toBeEnabled();
    // Navigate again from dashboard so the detail helper has the same initial state.
    await detail(p);
    await expect(
      main(p).getByRole("button", {
        name: /^(Add|Create|Edit|Delete|Remove|Sync)(\s|$)/i,
      }),
    ).toHaveCount(0);
    await expect(main(p).getByRole("tab")).toHaveCount(0);
  }));

/**
 * Test ID: WH-16
 * Role: Admin
 * Module: Warehouses
 * Objective: Verify WH-16 - Back navigation and list restoration using the explicit actions and assertions in this test.
 * Steps: Follow the WH-16 - Back navigation and list restoration flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - WH-16 - Back navigation and list restoration", async ({
  page: p,
}) =>
  safe(p, async () => {
    const { d } = await detail(p);
    await main(p).getByRole("button", { name: "Back", exact: true }).click();
    await expect(search(p)).toBeVisible();
    await validateRows(p, d.warehouses);
    await count(p, d.pagination.total);
    expect(new URL(p.url()).searchParams.get("warehouseId")).toBeNull();
  }));
