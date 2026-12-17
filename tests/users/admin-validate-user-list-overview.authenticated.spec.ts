import { test, expect} from "@playwright/test";
import { main, table, rows, search, headers, safe, resultCount, open, full, summary } from "../../helpers/user-list.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(90000);

/**
 * Test ID: USR-01
 * Role: Admin
 * Module: Users
 * Objective: Verify USR-01 - Users navigation using the explicit actions and assertions in this test.
 * Steps: Follow the USR-01 - Users navigation flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - USR-01 - Users navigation", async ({ page: p }) =>
  safe(p, async () => {
    await open(p);
    expect(new URL(p.url()).searchParams.get("view")).toBe("Users");
    await expect(
      p
        .getByRole("banner")
        .getByRole("heading", { name: "Users", exact: true }),
    ).toBeVisible();
  }));

/**
 * Test ID: USR-02
 * Role: Admin
 * Module: Users
 * Objective: Verify USR-02 - Listing headers and controls using the explicit actions and assertions in this test.
 * Steps: Follow the USR-02 - Listing headers and controls flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - USR-02 - Listing headers and controls", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    await expect(table(p).getByRole("columnheader")).toHaveText(headers);
    await expect(search(p)).toHaveAttribute(
      "placeholder",
      /Search by name, email, role, status, or warehouse/,
    );
    await expect(
      main(p).getByRole("button", { name: "Filters", exact: true }),
    ).toBeEnabled();
    await expect(
      main(p).getByRole("button", { name: "Add User", exact: true }),
    ).toBeEnabled();
    const edits = rows(p)
      .getByRole("button")
      .filter({ has: p.locator("svg.lucide-pencil") });
    await expect(edits).toHaveCount(d.users.length);
  }));

/**
 * Test ID: USR-03
 * Role: Admin
 * Module: Users
 * Objective: Verify USR-03 - List API and UI consistency using the explicit actions and assertions in this test.
 * Steps: Follow the USR-03 - List API and UI consistency flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - USR-03 - List API and UI consistency", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    expect(new Set(d.users.map((u) => u.id)).size).toBe(d.users.length);
    expect(d.users.length).toBe(
      Math.min(d.pagination.total, d.pagination.limit),
    );
    expect(d.pagination.totalPages).toBe(
      Math.ceil(d.pagination.total / d.pagination.limit),
    );
    for (const u of d.users) {
      expect(u.id).toBeGreaterThan(0);
      expect(u.email).not.toBe("");
      expect(u.roleId).toBeGreaterThan(0);
      expect(
        u.warehouses.filter((w) => w.isPrimary).length,
      ).toBeLessThanOrEqual(1);
    }
  }));

/**
 * Test ID: USR-04
 * Role: Admin
 * Module: Users
 * Objective: Verify USR-04 - Summary counts using the explicit actions and assertions in this test.
 * Steps: Follow the USR-04 - Summary counts flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - USR-04 - Summary counts", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    const c = d.displayCounts;
    const u = full(d);
    expect(c.totalUsers).toBe(d.pagination.total);
    expect(c.activeUsers).toBe(u.filter((x) => x.status === "ACTIVE").length);
    expect(c.inactiveUsers).toBe(
      u.filter((x) => x.status === "INACTIVE").length,
    );
    await summary(p, "Total Users", c.totalUsers);
    await summary(p, "Active", c.activeUsers);
    await summary(p, "Inactive", c.inactiveUsers);
    await resultCount(p, d.pagination.total);
  }));
