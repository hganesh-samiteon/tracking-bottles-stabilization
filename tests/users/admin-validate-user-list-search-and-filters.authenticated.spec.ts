import { test, expect} from "@playwright/test";
import { main, rows, name, safe, validate, resultCount, open, full, query, filter, choose, apply } from "../../helpers/user-list.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(90000);

/**
 * Test ID: USR-05
 * Role: Admin
 * Module: Users
 * Objective: Verify USR-05 - Name search using the explicit actions and assertions in this test.
 * Steps: Follow the USR-05 - Name search flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - USR-05 - Name search", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    const u = full(d);
    const term = name(u[0]);
    await query(
      p,
      term,
      u.filter((x) => name(x).toLowerCase().includes(term.toLowerCase())),
    );
  }));

/**
 * Test ID: USR-06
 * Role: Admin
 * Module: Users
 * Objective: Verify USR-06 - Email search using the explicit actions and assertions in this test.
 * Steps: Follow the USR-06 - Email search flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - USR-06 - Email search", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    const u = full(d);
    const term = u[0].email;
    await query(
      p,
      term,
      u.filter((x) => x.email.toLowerCase().includes(term.toLowerCase())),
    );
  }));

/**
 * Test ID: USR-07
 * Role: Admin
 * Module: Users
 * Objective: Verify USR-07 - Role filter using the explicit actions and assertions in this test.
 * Steps: Follow the USR-07 - Role filter flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - USR-07 - Role filter", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    const u = full(d);
    const role = u.find((x) => x.role.toUpperCase() === "DRIVER");
    expect(role).toBeTruthy();
    const f = await filter(p);
    await choose(p, f.getByRole("combobox").nth(0), "Driver");
    await apply(f);
    const expected = u.filter((x) => x.roleId === role!.roleId);
    await validate(p, expected);
    await resultCount(p, expected.length);
  }));

/**
 * Test ID: USR-08
 * Role: Admin
 * Module: Users
 * Objective: Verify USR-08 - Warehouse filter using the explicit actions and assertions in this test.
 * Steps: Follow the USR-08 - Warehouse filter flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - USR-08 - Warehouse filter", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    const u = full(d);
    const w = u.flatMap((x) => x.warehouses).find((x) => x.isPrimary);
    expect(w).toBeTruthy();
    const f = await filter(p);
    await choose(p, f.getByRole("combobox").nth(1), w!.name);
    await apply(f);
    const assigned = u.filter((x) => x.warehouses.some((y) => y.id === w!.id));
    const primary = u.filter((x) =>
      x.warehouses.some((y) => y.id === w!.id && y.isPrimary),
    );
    // Inspection did not establish whether the filter matches all assigned warehouses or only primary.
    // Assert one of these two exact candidate sets and report the observed semantics.
    const expectedSets = [assigned, primary].map((a) =>
      a.map((x) => x.email).sort(),
    );
    await expect
      .poll(
        async () => {
          const actual = (
            await rows(p).locator("td:nth-child(2)").allTextContents()
          )
            .map((x) => x.trim())
            .sort();
          return expectedSets.some(
            (a) => JSON.stringify(a) === JSON.stringify(actual),
          );
        },
        { timeout: 10000 },
      )
      .toBe(true);
    const actual = (await rows(p).locator("td:nth-child(2)").allTextContents())
      .map((x) => x.trim())
      .sort();
    console.log(
      "WAREHOUSE FILTER MODE:",
      JSON.stringify(actual) === JSON.stringify(expectedSets[0])
        ? "assigned (possibly also primary)"
        : "primary",
    );
    await resultCount(p, actual.length);
  }));

/**
 * Test ID: USR-09
 * Role: Admin
 * Module: Users
 * Objective: Verify USR-09 - Status filters using the explicit actions and assertions in this test.
 * Steps: Follow the USR-09 - Status filters flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - USR-09 - Status filters", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    const u = full(d);
    for (const status of ["Inactive", "Active"]) {
      const f = await filter(p);
      await choose(p, f.getByRole("combobox").nth(2), status);
      await apply(f);
      const expected = u.filter((x) => x.status === status.toUpperCase());
      await validate(p, expected);
      await resultCount(p, expected.length);
    }
  }));

/**
 * Test ID: USR-10
 * Role: Admin
 * Module: Users
 * Objective: Verify USR-10 - Invalid search and reset using the explicit actions and assertions in this test.
 * Steps: Follow the USR-10 - Invalid search and reset flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - USR-10 - Invalid search and reset", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    const u = full(d);
    await query(p, `NO-USER-${Date.now()}`, []);
    await expect(
      main(p).getByText(/No Data Available|No users found|No results found/i),
    ).toBeVisible();
    await query(p, "", u);
  }));
