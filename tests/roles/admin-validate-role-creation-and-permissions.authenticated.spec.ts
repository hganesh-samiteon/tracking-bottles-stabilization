import { test, expect} from "@playwright/test";
import { main, rows, title, field, boxes, moduleRow, safe, open, add, fill, cancel, reject, submit } from "../../helpers/roles.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(90000);

/**
 * Test ID: ROL-07
 * Role: Admin
 * Module: Roles
 * Objective: Verify ROL-07 - Add Role form defaults using the explicit actions and assertions in this test.
 * Steps: Follow the ROL-07 - Add Role form defaults flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - ROL-07 - Add Role form defaults", async ({ page: p }) =>
  safe(p, async () => {
    await open(p);
    await add(p);
    await expect(field(p, "name")).toHaveValue("");
    await expect(field(p, "level")).toHaveValue("");
    await expect(
      main(p).getByRole("textbox", { name: "Description", exact: true }),
    ).toHaveValue("");
    const status = main(p).getByRole("combobox");
    await expect(status).toContainText("Active");
    await expect(status).toBeDisabled();
  }));

/**
 * Test ID: ROL-08
 * Role: Admin
 * Module: Roles
 * Objective: Verify ROL-08 - Mandatory fields using the explicit actions and assertions in this test.
 * Steps: Follow the ROL-08 - Mandatory fields flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - ROL-08 - Mandatory fields", async ({ page: p }) =>
  safe(p, async (w) => {
    await open(p);
    await add(p);
    await reject(p, w, "empty form");
    await field(p, "level").fill("81");
    await reject(p, w, "missing name");
    await field(p, "name").fill("Automation Role");
    await field(p, "level").fill("");
    await reject(p, w, "missing level");
  }));

/**
 * Test ID: ROL-09
 * Role: Admin
 * Module: Roles
 * Objective: Verify ROL-09 - Whitespace name using the explicit actions and assertions in this test.
 * Steps: Follow the ROL-09 - Whitespace name flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - ROL-09 - Whitespace name", async ({ page: p }) =>
  safe(p, async (w) => {
    await open(p);
    await add(p);
    await fill(p);
    await field(p, "name").fill("   ");
    await reject(p, w, "whitespace name");
  }));

/**
 * Test ID: ROL-10
 * Role: Admin
 * Module: Roles
 * Objective: Verify ROL-10 - Level lower boundary using the explicit actions and assertions in this test.
 * Steps: Follow the ROL-10 - Level lower boundary flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - ROL-10 - Level lower boundary", async ({ page: p }) =>
  safe(p, async (w) => {
    await open(p);
    await add(p);
    await fill(p);
    for (const v of ["0", "10", "-1"]) {
      await field(p, "level").fill(v);
      await reject(p, w, "level " + v);
    }
  }));

/**
 * Test ID: ROL-11
 * Role: Admin
 * Module: Roles
 * Objective: Verify ROL-11 - Module matrix structure using the explicit actions and assertions in this test.
 * Steps: Follow the ROL-11 - Module matrix structure flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - ROL-11 - Module matrix structure", async ({ page: p }) =>
  safe(p, async () => {
    const { mods } = await open(p);
    await add(p);
    await expect(main(p).getByRole("columnheader")).toHaveText([
      "Module",
      "create",
      "read",
      "update",
    ]);
    const expected = mods
      .filter((m) => m.code !== "LOCATIONS")
      .map((m) => title(m.name));
    await expect(rows(p)).toHaveCount(expected.length);
    await expect(boxes(p)).toHaveCount(expected.length * 3);
    for (const n of expected) {
      await expect(moduleRow(p, n)).toHaveCount(1);
      await expect(moduleRow(p, n).getByRole("checkbox")).toHaveCount(3);
    }
    console.log("Excluded module: LOCATIONS");
  }));

/**
 * Test ID: ROL-12
 * Role: Admin
 * Module: Roles
 * Objective: Verify ROL-12 - Individual permission toggle using the explicit actions and assertions in this test.
 * Steps: Follow the ROL-12 - Individual permission toggle flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - ROL-12 - Individual permission toggle", async ({ page: p }) =>
  safe(p, async () => {
    await open(p);
    await add(p);
    const b = moduleRow(p, "Assets").getByRole("checkbox").nth(1);
    await expect(b).not.toBeChecked();
    await b.click();
    await expect(b).toBeChecked();
    await b.click();
    await expect(b).not.toBeChecked();
  }));

/**
 * Test ID: ROL-13
 * Role: Admin
 * Module: Roles
 * Objective: Verify ROL-13 - Multiple module selection using the explicit actions and assertions in this test.
 * Steps: Follow the ROL-13 - Multiple module selection flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - ROL-13 - Multiple module selection", async ({ page: p }) =>
  safe(p, async () => {
    await open(p);
    await add(p);
    for (const n of ["Assets", "Orders", "Reports"]) {
      const b = moduleRow(p, n).getByRole("checkbox").nth(1);
      await b.click();
      await expect(b).toBeChecked();
    }
    await expect(
      main(p).locator("[role=checkbox][aria-checked=true]"),
    ).toHaveCount(3);
  }));

/**
 * Test ID: ROL-14
 * Role: Admin
 * Module: Roles
 * Objective: Verify ROL-14 - Role creation without permissions blocked using the explicit actions and assertions in this test.
 * Steps: Follow the ROL-14 - Role creation without permissions blocked flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - ROL-14 - Role creation without permissions blocked", async ({
  page: p,
}) =>
  safe(
    p,
    async (w) => {
      await open(p);
      await add(p);
      const name = await fill(p, "11");
      await expect(
        main(p).locator("[role=checkbox][aria-checked=true]"),
      ).toHaveCount(0);
      await submit(p, w, name, 11);
    },
    1,
  ));

/**
 * Test ID: ROL-15
 * Role: Admin
 * Module: Roles
 * Objective: Verify ROL-15 - Role creation with permissions blocked using the explicit actions and assertions in this test.
 * Steps: Follow the ROL-15 - Role creation with permissions blocked flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - ROL-15 - Role creation with permissions blocked", async ({
  page: p,
}) =>
  safe(
    p,
    async (w) => {
      const { mods } = await open(p);
      await add(p);
      const name = await fill(p);
      await main(p)
        .getByRole("textbox", { name: "Description", exact: true })
        .fill("Automation validation only");
      await moduleRow(p, "Assets").getByRole("checkbox").nth(1).click();
      const payload = await submit(p, w, name, 81);
      expect(payload.description).toBe("Automation validation only");
      console.log(
        "EXPECTED SELECTED MODULE:",
        mods.find((m) => m.code === "ASSETS")?.id,
        "read",
      );
      expect(JSON.stringify(payload)).toMatch(/permission/i);
    },
    1,
  ));

/**
 * Test ID: ROL-16
 * Role: Admin
 * Module: Roles
 * Objective: Verify ROL-16 - Cancel and reset draft permissions using the explicit actions and assertions in this test.
 * Steps: Follow the ROL-16 - Cancel and reset draft permissions flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - ROL-16 - Cancel and reset draft permissions", async ({
  page: p,
}) =>
  safe(p, async () => {
    const { data } = await open(p);
    await add(p);
    await fill(p);
    await moduleRow(p, "Assets").getByRole("checkbox").nth(1).click();
    await cancel(p);
    await expect(rows(p)).toHaveCount(data.length);
    await add(p);
    await expect(field(p, "name")).toHaveValue("");
    await expect(
      main(p).locator("[role=checkbox][aria-checked=true]"),
    ).toHaveCount(0);
    await cancel(p);
  }));
