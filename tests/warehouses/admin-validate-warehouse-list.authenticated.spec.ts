import { test, expect} from "@playwright/test";
import { main, table, search, combo, headers, safe, count, range, open, query, size } from "../../helpers/warehouses.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(90000);

/**
 * Test ID: WH-01
 * Role: Admin
 * Module: Warehouses
 * Objective: Verify WH-01 - Warehouses navigation using the explicit actions and assertions in this test.
 * Steps: Follow the WH-01 - Warehouses navigation flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - WH-01 - Warehouses navigation", async ({ page: p }) =>
  safe(p, async () => {
    await open(p);
    expect(new URL(p.url()).searchParams.get("view")).toBe("Warehouses");
    await expect(
      p
        .getByRole("banner")
        .getByRole("heading", { name: "Warehouses", exact: true }),
    ).toBeVisible();
  }));

/**
 * Test ID: WH-02
 * Role: Admin
 * Module: Warehouses
 * Objective: Verify WH-02 - Listing headers and controls using the explicit actions and assertions in this test.
 * Steps: Follow the WH-02 - Listing headers and controls flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - WH-02 - Listing headers and controls", async ({ page: p }) =>
  safe(p, async () => {
    await open(p);
    await expect(table(p).getByRole("columnheader")).toHaveText(headers);
    await expect(search(p)).toHaveAttribute(
      "placeholder",
      /Search by name or code/,
    );
    await expect(combo(p)).toBeEnabled();
    await expect(
      main(p).getByRole("button", { name: "Sync", exact: true }),
    ).toBeEnabled();
  }));

/**
 * Test ID: WH-03
 * Role: Admin
 * Module: Warehouses
 * Objective: Verify WH-03 - Warehouse list API contract and UI mapping using the explicit actions and assertions in this test.
 * Steps: Follow the WH-03 - Warehouse list API contract and UI mapping flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - WH-03 - Warehouse list API contract and UI mapping", async ({
  page: p,
}) =>
  safe(p, async () => {
    const d = await open(p);
    expect(new Set(d.warehouses.map((w) => w.id)).size).toBe(
      d.warehouses.length,
    );
    expect(d.warehouses.length).toBe(
      Math.min(d.pagination.total, d.pagination.limit),
    );
    expect(d.pagination.totalPages).toBe(
      Math.ceil(d.pagination.total / d.pagination.limit),
    );
    for (const w of d.warehouses) {
      expect(w.id).toBeGreaterThan(0);
      expect(w.name.trim()).not.toBe("");
      expect(w.code.trim()).not.toBe("");
    }
  }));

/**
 * Test ID: WH-04
 * Role: Admin
 * Module: Warehouses
 * Objective: Verify WH-04 - Count and last synced date using the explicit actions and assertions in this test.
 * Steps: Follow the WH-04 - Count and last synced date flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - WH-04 - Count and last synced date", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    await count(p, d.pagination.total);
    const date = await p.evaluate(
      (v) =>
        new Date(v)
          .toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })
          .replace(/,/g, ""),
      d.lastSyncedAt,
    );
    await expect
      .poll(async () => (await main(p).ariaSnapshot()).replace(/,/g, ""))
      .toContain(`Last Synced At: ${date}`);
  }));

/**
 * Test ID: WH-05
 * Role: Admin
 * Module: Warehouses
 * Objective: Verify WH-05 - Name search using the explicit actions and assertions in this test.
 * Steps: Follow the WH-05 - Name search flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - WH-05 - Name search", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    const w = d.warehouses.find(
      (x) => x.name.toLowerCase() !== x.code.toLowerCase(),
    )!;
    expect(w).toBeTruthy();
    const result = await query(p, d, w.name);
    expect(result.some((x) => x.id === w.id)).toBe(true);
  }));

/**
 * Test ID: WH-06
 * Role: Admin
 * Module: Warehouses
 * Objective: Verify WH-06 - Code search using the explicit actions and assertions in this test.
 * Steps: Follow the WH-06 - Code search flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - WH-06 - Code search", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    const w = d.warehouses.find(
      (x) => !x.name.toLowerCase().includes(x.code.toLowerCase()),
    )!;
    expect(w).toBeTruthy();
    const result = await query(p, d, w.code);
    expect(result.some((x) => x.id === w.id)).toBe(true);
  }));

/**
 * Test ID: WH-07
 * Role: Admin
 * Module: Warehouses
 * Objective: Verify WH-07 - Invalid search and empty result using the explicit actions and assertions in this test.
 * Steps: Follow the WH-07 - Invalid search and empty result flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - WH-07 - Invalid search and empty result", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    expect(await query(p, d, `NO-WAREHOUSE-${Date.now()}`)).toHaveLength(0);
    await expect(
      main(p).getByText(
        /No Data Available|No warehouses found|No results found/i,
      ),
    ).toBeVisible();
    await count(p, 0);
  }));

/**
 * Test ID: WH-08
 * Role: Admin
 * Module: Warehouses
 * Objective: Verify WH-08 - Search reset using the explicit actions and assertions in this test.
 * Steps: Follow the WH-08 - Search reset flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - WH-08 - Search reset", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    await query(p, d, d.warehouses[0].name);
    await query(p, d, "");
    await count(p, d.pagination.total);
    await range(p, d.pagination.total, d.pagination.limit);
  }));

/**
 * Test ID: WH-09
 * Role: Admin
 * Module: Warehouses
 * Objective: Verify WH-09 - Single-page pagination boundaries using the explicit actions and assertions in this test.
 * Steps: Follow the WH-09 - Single-page pagination boundaries flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - WH-09 - Single-page pagination boundaries", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    expect(d.pagination.totalPages).toBe(1);
    await range(p, d.pagination.total, d.pagination.limit);
    const arrows = main(p)
      .getByRole("button")
      .filter({
        has: p.locator("svg.lucide-chevron-left, svg.lucide-chevron-right"),
      });
    await expect(arrows).toHaveCount(4);
    for (const b of await arrows.all()) await expect(b).toBeDisabled();
  }));

/**
 * Test ID: WH-10
 * Role: Admin
 * Module: Warehouses
 * Objective: Verify WH-10 - Page size options and changes using the explicit actions and assertions in this test.
 * Steps: Follow the WH-10 - Page size options and changes flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - WH-10 - Page size options and changes", async ({ page: p }) =>
  safe(p, async () => {
    const initial = await open(p);
    await combo(p).click();
    const options = p.getByRole("option").filter({ visible: true });
    await expect(options).toHaveText(["10", "20", "50", "100"]);
    await p.keyboard.press("Escape");
    await expect(options).toHaveCount(0);
    for (const n of [10, 50, 100, 20]) {
      const d = await size(p, n);
      expect(d.pagination.limit).toBe(n);
      expect(d.pagination.total).toBe(initial.pagination.total);
      expect(d.warehouses.length).toBe(Math.min(n, d.pagination.total));
    }
  }));
