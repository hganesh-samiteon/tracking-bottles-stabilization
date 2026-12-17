import { test, expect} from "@playwright/test";
import { endpoint, relevant, safe, validate, open, field, cancel, edit} from "../../helpers/user-management.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(90000);

/**
 * Test ID: USR-19
 * Role: Admin
 * Module: Users
 * Objective: Verify USR-19 - Edit User update payload blocked using the explicit actions and assertions in this test.
 * Steps: Follow the USR-19 - Edit User update payload blocked flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The captured request payload matches the asserted contract; the intercepted request is not a persistent application change.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - USR-19 - Edit User update payload blocked", async ({ page: p }) =>
  safe(
    p,
    async (writes) => {
      const data = await open(p);
      const u = data.users.find((x) => x.role === "Branch Manager");
      expect(u).toBeTruthy();
      const d = await edit(p, u!);
      await expect(field(d, "Last Name *")).toHaveValue(u!.lastName);
      await expect(d.locator("#edit-email")).toHaveValue(u!.email);
      await expect(d.locator("#edit-email")).toBeDisabled();
      await expect(d.locator("#edit-role")).toBeDisabled();
      const updated = "AutomationEdit";
      await field(d, "First Name *").fill(updated);
      const save = d.getByRole("button", {
        name: /^(Save Changes|Update User|Save User|Save)$/i,
      });
      await expect(save).toHaveCount(1);
      await save.click({ timeout: 10000 });
      await expect
        .poll(() => relevant(writes).length, { timeout: 10000 })
        .toBe(1);
      const w = relevant(writes)[0];
      expect(["PATCH", "PUT"]).toContain(w.method);
      expect(w.endpoint).toBe(`${endpoint}/${u!.id}`);
      expect(w.origin).toBe(new URL(p.url()).origin);
      expect(w.payload).toMatchObject({ firstName: updated });
      console.log("UPDATE PAYLOAD KEYS:", Object.keys(w.payload as object));
    },
    1,
  ));

/**
 * Test ID: USR-20
 * Role: Admin
 * Module: Users
 * Objective: Verify USR-20 - Edit cancellation restores original user using the explicit actions and assertions in this test.
 * Steps: Follow the USR-20 - Edit cancellation restores original user flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - USR-20 - Edit cancellation restores original user", async ({
  page: p,
}) =>
  safe(p, async () => {
    const data = await open(p);
    const u = data.users.find((x) => x.role === "Branch Manager");
    expect(u).toBeTruthy();
    const d = await edit(p, u!);
    await field(d, "First Name *").fill("CancelledChange");
    await cancel(d);
    await validate(p, data.users);
    const fresh = await edit(p, u!);
    await expect(field(fresh, "First Name *")).toHaveValue(u!.firstName);
    await cancel(fresh);
  }));
