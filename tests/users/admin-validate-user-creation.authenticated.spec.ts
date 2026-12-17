import { test, expect} from "@playwright/test";
import { endpoint, safe, open, choose, btn, field, add, cancel, synthetic, fillIdentity, role, warehouse, reject, blocked } from "../../helpers/user-management.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(90000);

/**
 * Test ID: USR-13
 * Role: Admin
 * Module: Users
 * Objective: Verify USR-13 - Add User defaults using the explicit actions and assertions in this test.
 * Steps: Follow the USR-13 - Add User defaults flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - USR-13 - Add User defaults", async ({ page: p }) =>
  safe(p, async () => {
    await open(p);
    const d = await add(p);
    for (const l of ["First Name *", "Last Name *", "Email *", "Phone"])
      await expect(field(d, l)).toHaveValue("");
    await expect(d.getByRole("combobox").nth(0)).toContainText("Select a role");
    await expect(
      d.getByRole("combobox", { name: "Country code" }),
    ).toContainText("+1");
    await expect(d.getByRole("combobox").nth(2)).toContainText("Active");
    await expect(btn(d, "Select warehouses")).toBeVisible();
    await expect(d.locator("input[type=password]")).toHaveCount(0);
    await cancel(d);
  }));

/**
 * Test ID: USR-14
 * Role: Admin
 * Module: Users
 * Objective: Verify USR-14 - Mandatory field validation using the explicit actions and assertions in this test.
 * Steps: Follow the USR-14 - Mandatory field validation flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - USR-14 - Mandatory field validation", async ({ page: p }) =>
  safe(p, async (writes) => {
    await open(p);
    const d = await add(p);
    await reject(d, writes);
    const u = synthetic();
    await fillIdentity(d, u);
    await reject(d, writes); // Missing role.
    await role(p, d);
    await field(d, "First Name *").fill(" ");
    await reject(d, writes);
    await cancel(d);
  }));

/**
 * Test ID: USR-15
 * Role: Admin
 * Module: Users
 * Objective: Verify USR-15 - Invalid email validation using the explicit actions and assertions in this test.
 * Steps: Follow the USR-15 - Invalid email validation flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - USR-15 - Invalid email validation", async ({ page: p }) =>
  safe(p, async (writes) => {
    const data = await open(p);
    const w = data.users.flatMap((u) => u.warehouses).find((w) => w.isPrimary);
    expect(w).toBeTruthy();
    const d = await add(p);
    await fillIdentity(d, { ...synthetic(), email: "not-an-email" });
    await role(p, d);
    await warehouse(p, d, w!.name);
    await expect(field(d, "Email *")).toHaveAttribute("type", "email");
    expect(
      await field(d, "Email *").evaluate(
        (e) => (e as HTMLInputElement).validity.typeMismatch,
      ),
    ).toBe(true);
    await reject(d, writes);
    await cancel(d);
  }));

/**
 * Test ID: USR-16
 * Role: Admin
 * Module: Users
 * Objective: Verify USR-16 - Role and status selection using the explicit actions and assertions in this test.
 * Steps: Follow the USR-16 - Role and status selection flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - USR-16 - Role and status selection", async ({ page: p }) =>
  safe(p, async () => {
    await open(p);
    const d = await add(p);
    const c = d.getByRole("combobox").nth(0);
    await c.click();
    const opts = p.getByRole("option").filter({ visible: true });
    await expect(opts.first()).toBeVisible();
    const names = await opts.allTextContents();
    expect(names.map((x) => x.trim().toLowerCase())).toEqual(
      expect.arrayContaining(["branch manager", "driver", "warehouse"]),
    );
    await p.keyboard.press("Escape");
    await role(p, d);
    await expect(c).toContainText(/Branch manager/i);
    const status = d.getByRole("combobox").nth(2);
    await choose(p, status, "Inactive");
    await expect(status).toContainText("Inactive");
    await choose(p, status, "Active");
    await expect(status).toContainText("Active");
    await cancel(d);
  }));

/**
 * Test ID: USR-17
 * Role: Admin
 * Module: Users
 * Objective: Verify USR-17 - Warehouse selection and cancellation using the explicit actions and assertions in this test.
 * Steps: Follow the USR-17 - Warehouse selection and cancellation flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - USR-17 - Warehouse selection and cancellation", async ({
  page: p,
}) =>
  safe(p, async () => {
    const data = await open(p);
    const w = data.users.flatMap((u) => u.warehouses).find((w) => w.isPrimary);
    expect(w).toBeTruthy();
    const d = await add(p);
    await role(p, d);
    await warehouse(p, d, w!.name);
    await cancel(d);
    const fresh = await add(p);
    await expect(btn(fresh, "Select warehouses")).toBeVisible();
    await cancel(fresh);
  }));

/**
 * Test ID: USR-18
 * Role: Admin
 * Module: Users
 * Objective: Verify USR-18 - Creation payload blocked using the explicit actions and assertions in this test.
 * Steps: Follow the USR-18 - Creation payload blocked flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The captured request payload matches the asserted contract; the intercepted request is not a persistent application change.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - USR-18 - Creation payload blocked", async ({ page: p }) =>
  safe(
    p,
    async (writes) => {
      const data = await open(p);
      const bm = data.users.find(
        (u) =>
          u.role === "Branch Manager" && u.warehouses.some((w) => w.isPrimary),
      );
      expect(bm).toBeTruthy();
      const w = bm!.warehouses.find((w) => w.isPrimary)!;
      const d = await add(p);
      const u = synthetic();
      await fillIdentity(d, u);
      await role(p, d);
      await warehouse(p, d, w.name);
      await btn(d, "Create User").click({ timeout: 10000 });
      const payload = await blocked(p, writes, "POST", endpoint);
      expect(payload).toMatchObject({
        ...u,
        roleId: bm!.roleId,
        status: "ACTIVE",
      });
      console.log("CREATE PAYLOAD KEYS:", Object.keys(payload));
    },
    1,
  ));
