import { test, expect} from "@playwright/test";
import { main, button, title, moduleRow, safe, open } from "../../helpers/roles.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(90000);

/**
 * Test ID: ROL-01
 * Role: Admin
 * Module: Roles
 * Objective: Verify ROL-01 - Roles navigation using the explicit actions and assertions in this test.
 * Steps: Follow the ROL-01 - Roles navigation flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - ROL-01 - Roles navigation", async ({ page: p }) =>
  safe(p, async () => {
    await open(p);
    await expect(
      p
        .getByRole("banner")
        .getByRole("heading", { name: "Roles", exact: true }),
    ).toBeVisible();
    expect(new URL(p.url()).searchParams.get("view")).toBe("Roles");
  }));

/**
 * Test ID: ROL-02
 * Role: Admin
 * Module: Roles
 * Objective: Verify ROL-02 - Table headers and controls using the explicit actions and assertions in this test.
 * Steps: Follow the ROL-02 - Table headers and controls flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - ROL-02 - Table headers and controls", async ({ page: p }) =>
  safe(p, async () => {
    await open(p);
    await expect(main(p).getByRole("columnheader")).toHaveText([
      "Role",
      "Level",
      "Status",
      "",
    ]);
    await expect(button(p, "Add Role")).toBeEnabled();
  }));

/**
 * Test ID: ROL-03
 * Role: Admin
 * Module: Roles
 * Objective: Verify ROL-03 - Role API and UI mapping using the explicit actions and assertions in this test.
 * Steps: Follow the ROL-03 - Role API and UI mapping flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - ROL-03 - Role API and UI mapping", async ({ page: p }) =>
  safe(p, async () => {
    const { data } = await open(p);
    for (const r of data) {
      const row = moduleRow(p, title(r.name));
      await expect(row).toHaveCount(1);
      await expect(row.getByRole("cell").nth(1)).toHaveText(String(r.level));
      await expect(row.getByRole("cell").nth(2)).toHaveText(title(r.status));
    }
  }));

/**
 * Test ID: ROL-04
 * Role: Admin
 * Module: Roles
 * Objective: Verify ROL-04 - Role count and unique identity using the explicit actions and assertions in this test.
 * Steps: Follow the ROL-04 - Role count and unique identity flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - ROL-04 - Role count and unique identity", async ({ page: p }) =>
  safe(p, async () => {
    const { data } = await open(p);
    expect(new Set(data.map((r) => r.id)).size).toBe(data.length);
    expect(new Set(data.map((r) => r.code)).size).toBe(data.length);
    await expect(
      main(p).getByText(
        `${data.length} ${data.length === 1 ? "role" : "roles"}`,
        {
          exact: true,
        },
      ),
    ).toBeVisible();
  }));

/**
 * Test ID: ROL-05
 * Role: Admin
 * Module: Roles
 * Objective: Verify ROL-05 - Existing role edit restrictions using the explicit actions and assertions in this test.
 * Steps: Follow the ROL-05 - Existing role edit restrictions flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - ROL-05 - Existing role edit restrictions", async ({ page: p }) =>
  safe(p, async () => {
    const { data } = await open(p);
    const edit = main(p).getByRole("button", {
      name: "Edit role",
      exact: true,
    });
    await expect(edit).toHaveCount(data.length);
    for (const e of await edit.all()) await expect(e).toBeDisabled();
  }));

/**
 * Test ID: ROL-06
 * Role: Admin
 * Module: Roles
 * Objective: Verify ROL-06 - Permission access controls using the explicit actions and assertions in this test.
 * Steps: Follow the ROL-06 - Permission access controls flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - ROL-06 - Permission access controls", async ({ page: p }) =>
  safe(p, async () => {
    const { data } = await open(p);
    const perms = main(p).getByRole("button", {
      name: "Permissions",
      exact: true,
    });
    await expect(perms).toHaveCount(data.length);
    for (const e of await perms.all()) await expect(e).toBeEnabled();
    const beforeUrl = p.url();
    const before = await main(p).ariaSnapshot({ timeout: 3000 });
    await perms.first().click();
    await expect
      .poll(
        async () => ({
          url: p.url(),
          main: await main(p).ariaSnapshot({ timeout: 3000 }),
          dialogs: await p.getByRole("dialog").count(),
        }),
        { timeout: 10000 },
      )
      .not.toEqual({ url: beforeUrl, main: before, dialogs: 0 });
    console.log(
      "EXISTING ROLE PERMISSIONS SCREEN:",
      await p.locator("body").ariaSnapshot({ timeout: 5000 }),
    );
  }));
