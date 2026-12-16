import { test, expect, type Page } from "@playwright/test";
import { openAssetList } from "../../helpers/asset-list-filter.helper";
import { protectAssetEditRequests } from "../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(90000);
type Role = {
  id: number;
  name: string;
  code: string;
  level: number;
  status: string;
  description: string | null;
};
type Module = { id: number; name: string; code: string };
type Write = Awaited<ReturnType<typeof protectAssetEditRequests>>[number];
const relevant = (w: Write[]) =>
  w.filter(
    (x) =>
      !(
        x.origin === "https://events.mapbox.com" &&
        x.endpoint === "/events/v2" &&
        x.method === "POST"
      ),
  );
const main = (p: Page) => p.getByRole("main");
const button = (p: Page, name: string) =>
  main(p).getByRole("button", { name, exact: true });
const rows = (p: Page) =>
  main(p).getByRole("table").filter({ visible: true }).locator("tbody tr");
const title = (s: string) =>
  s
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
const field = (p: Page, id: string) => main(p).locator("#role-" + id);
const boxes = (p: Page) => main(p).getByRole("checkbox");
const moduleRow = (p: Page, name: string) =>
  rows(p).filter({ has: p.getByRole("cell", { name, exact: true }) });
async function safe(p: Page, fn: (w: Write[]) => Promise<void>, expected = 0) {
  const writes = await protectAssetEditRequests(p);
  try {
    await fn(writes);
  } finally {
    const actual = relevant(writes);
    console.log("BLOCKED WRITES:", JSON.stringify(actual));
    expect.soft(actual.length).toBe(expected);
  }
}
async function open(p: Page) {
  await openAssetList(p);
  const wait = (path: string, query?: string) =>
    p.waitForResponse(
      (r) => {
        const u = new URL(r.url());
        return (
          r.request().method() === "GET" &&
          u.origin === new URL(p.url()).origin &&
          u.pathname === path &&
          (query === undefined ||
            u.searchParams.get("includeInactive") === query)
        );
      },
      { timeout: 25000 },
    );
  const roles = wait("/api/proxy/roles", "true");
  const modules = wait("/api/proxy/modules");
  const sidebar = p.getByRole("complementary");
  await sidebar
    .getByRole("button", { name: "User Management", exact: true })
    .click();
  await sidebar.getByRole("button", { name: "Roles", exact: true }).click();
  const [r, m] = await Promise.all([roles, modules]);
  expect(r.status()).toBe(200);
  expect(m.status()).toBe(200);
  const rb = await r.json(),
    mb = await m.json();
  expect(rb.success).toBe(true);
  expect(mb.success).toBe(true);
  const data = rb.data as Role[],
    mods = mb.data as Module[];
  expect(data.length).toBeGreaterThan(0);
  await expect(rows(p)).toHaveCount(data.length);
  console.log("ROLE COUNT:", data.length, "MODULE COUNT:", mods.length);
  return { data, mods };
}
async function add(p: Page) {
  await button(p, "Add Role").click();
  await expect(field(p, "name")).toBeVisible();
  await expect(button(p, "Create Role")).toBeVisible();
  await expect(
    main(p).getByRole("columnheader", { name: "Module", exact: true }),
  ).toBeVisible();
}
async function fill(p: Page, level = "81") {
  const name = "Automation Role " + Date.now();
  await field(p, "name").fill(name);
  await field(p, "level").fill(level);
  return name;
}
async function cancel(p: Page) {
  await button(p, "Cancel").click();
  await expect(button(p, "Add Role")).toBeVisible();
  await expect(field(p, "name")).toHaveCount(0);
}
async function reject(p: Page, w: Write[], label: string) {
  const submit = button(p, "Create Role");
  if (await submit.isEnabled()) await submit.click({ timeout: 10000 });
  await p.waitForTimeout(700);
  console.log(
    "VALIDATION:",
    label,
    (await main(p).ariaSnapshot({ timeout: 3000 }))
      .split("\n")
      .filter((x) => /required|greater|invalid|must|error/i.test(x))
      .slice(0, 12)
      .join("\n"),
  );
  expect(relevant(w)).toHaveLength(0);
  await expect(field(p, "name")).toBeVisible();
}
async function submit(p: Page, w: Write[], name: string, level: number) {
  await button(p, "Create Role").click({ timeout: 10000 });
  await expect.poll(() => relevant(w).length, { timeout: 10000 }).toBe(1);
  const a = relevant(w)[0];
  expect(a.method).toBe("POST");
  expect(a.endpoint).toBe("/api/proxy/roles");
  expect(a.payload).toMatchObject({ name, level });
  console.log("CREATE ROLE PAYLOAD:", JSON.stringify(a.payload));
  return a.payload as Record<string, unknown>;
}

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
test("Admin - ROL-09 - Whitespace name", async ({ page: p }) =>
  safe(p, async (w) => {
    await open(p);
    await add(p);
    await fill(p);
    await field(p, "name").fill("   ");
    await reject(p, w, "whitespace name");
  }));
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
