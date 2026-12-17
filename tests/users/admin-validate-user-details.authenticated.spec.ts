import { test, expect} from "@playwright/test";
import { endpoint, main, rows, name, safe, validate, open, btn } from "../../helpers/user-management.helper";
import type { User} from "../../helpers/user-management.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(90000);

/**
 * Test ID: USR-12
 * Role: Admin
 * Module: Users
 * Objective: Verify USR-12 - User details and API mapping using the explicit actions and assertions in this test.
 * Steps: Follow the USR-12 - User details and API mapping flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - USR-12 - User details and API mapping", async ({ page: p }) =>
  safe(p, async () => {
    const data = await open(p);
    const u = data.users.find((x) => x.warehouses.some((w) => w.isPrimary));
    expect(u).toBeTruthy();
    const pending = p.waitForResponse(
      (r) =>
        r.request().method() === "GET" &&
        new URL(r.url()).pathname === `${endpoint}/${u!.id}` &&
        new URL(r.url()).origin === new URL(p.url()).origin,
      { timeout: 20000 },
    );
    await rows(p)
      .filter({ has: p.getByRole("cell", { name: u!.email, exact: true }) })
      .locator("td:first-child")
      .click();
    const r = await pending;
    expect(r.status()).toBe(200);
    const body = await r.json();
    expect(body.success).toBe(true);
    const v = body.data as User;
    expect(v.id).toBe(u!.id);
    expect(v.email).toBe(u!.email);
    expect(v.roleId).toBe(u!.roleId);
    await expect(
      main(p).getByRole("heading", { name: name(v), exact: true }),
    ).toBeVisible();
    await expect(
      main(p)
        .locator("p")
        .and(p.getByText(v.email, { exact: true })),
    ).toBeVisible();
    for (const label of [
      "User Info",
      "First Name",
      "Last Name",
      "Created",
      "Last Updated",
      "Warehouses",
    ])
      await expect(main(p).getByText(label, { exact: true })).toBeVisible();
    if (v.roleDetails)
      await expect(
        main(p).getByText(v.roleDetails.code, { exact: true }),
      ).toBeVisible();
    for (const w of v.warehouses)
      await expect(
        main(p).getByText(w.isPrimary ? `${w.name} (Primary)` : w.name, {
          exact: true,
        }),
      ).toBeVisible();
    await btn(main(p), "Back").click();
    await validate(p, data.users);
  }));
