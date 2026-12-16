import { test, expect, type Page, type Locator } from "@playwright/test";
import { openAssetList } from "../../helpers/asset-list-filter.helper";
import { protectAssetEditRequests } from "../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(90000);
type User = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  roleDetails?: { code: string; name: string; description: string | null };
  roleId: number;
  status: string;
  warehouses: { id: number; name: string; isPrimary: boolean }[];
};
type Data = {
  users: User[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  displayCounts: {
    totalUsers: number;
    activeUsers: number;
    inactiveUsers: number;
    rolesCount: number;
  };
};
const endpoint = "/api/proxy/users";
const main = (p: Page) => p.getByRole("main");
const table = (p: Page) => main(p).getByRole("table").filter({ visible: true });
const rows = (p: Page) =>
  table(p)
    .locator("tbody tr")
    .filter({ has: p.locator("td:nth-child(6)") });
const search = (p: Page) => main(p).getByRole("searchbox");
const headers = [
  "Full Name",
  "Email",
  "Role",
  "Status",
  "Primary Warehouse",
  "Action",
];
const title = (s: string) =>
  s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
const name = (u: User) => `${u.firstName} ${u.lastName}`.trim();
const cells = (u: User) => [
  name(u),
  u.email,
  title(u.role),
  title(u.status),
  u.warehouses.find((w) => w.isPrimary)?.name || "—",
];
type Write = Awaited<ReturnType<typeof protectAssetEditRequests>>[number];
const relevant = (writes: Write[]) =>
  writes.filter(
    (w) =>
      !(
        w.origin === "https://events.mapbox.com" &&
        w.endpoint === "/events/v2" &&
        w.method === "POST"
      ),
  );
async function safe(
  p: Page,
  action: (writes: Write[]) => Promise<void>,
  expected = 0,
) {
  const writes = await protectAssetEditRequests(p);
  try {
    await action(writes);
  } finally {
    const actual = relevant(writes);
    console.log(
      "BLOCKED NON-TELEMETRY REQUESTS:",
      JSON.stringify(
        actual.map(({ method, endpoint }) => ({ method, endpoint })),
      ),
    );
    expect.soft(actual.length).toBe(expected);
  }
}
async function capture(
  p: Page,
  action: () => Promise<unknown>,
  limit = 20,
): Promise<Data> {
  const pending = p.waitForResponse(
    (r) => {
      const u = new URL(r.url());
      return (
        r.request().method() === "GET" &&
        u.origin === new URL(p.url()).origin &&
        u.pathname === endpoint &&
        u.searchParams.get("page") === "1" &&
        u.searchParams.get("limit") === String(limit)
      );
    },
    { timeout: 20000 },
  );
  const [r] = await Promise.all([pending, action()]);
  expect(r.status()).toBe(200);
  const body = await r.json();
  expect(body.success).toBe(true);
  console.log("USERS API PAGINATION:", JSON.stringify(body.data.pagination));
  return body.data as Data;
}
async function validate(p: Page, users: User[]) {
  await expect(rows(p)).toHaveCount(users.length);
  await expect
    .poll(
      () =>
        rows(p).evaluateAll((rs) =>
          rs.map((r) =>
            Array.from(r.querySelectorAll("td"))
              .slice(0, 5)
              .map((c) => (c.textContent || "").trim()),
          ),
        ),
      { timeout: 10000 },
    )
    .toEqual(users.map(cells));
}
async function resultCount(p: Page, total: number) {
  await expect
    .poll(
      async () =>
        (await main(p).ariaSnapshot({ timeout: 3000 })).replace(/,/g, ""),
      { timeout: 10000 },
    )
    .toMatch(new RegExp(`Results\\s+${total}\\s+users?\\b`, "i"));
}
async function open(p: Page) {
  await openAssetList(p);
  const sidebar = p.getByRole("complementary");
  const d = await capture(p, async () => {
    await sidebar
      .getByRole("button", { name: "User Management", exact: true })
      .click();
    const users = sidebar.getByRole("button", { name: "Users", exact: true });
    await expect(users).toBeVisible();
    if (new URL(p.url()).searchParams.get("view") !== "Users")
      await users.click();
  });
  await expect(search(p)).toBeVisible();
  expect(d.users.length).toBeGreaterThan(0);
  await validate(p, d.users);
  return d;
}
function full(d: Data) {
  expect(
    d.users.length,
    "Current tests require the entire visible user fixture on one page",
  ).toBe(d.pagination.total);
  return d.users;
}
async function query(p: Page, term: string, expected: User[]) {
  await search(p).fill(term);
  await expect(search(p)).toHaveValue(term);
  await validate(p, expected);
  await resultCount(p, expected.length);
  console.log("SEARCH MATCHES:", expected.length);
}
async function filter(p: Page) {
  await main(p)
    .getByRole("button", { name: /^Filters\b/i })
    .click();
  const d = p.getByRole("dialog", { name: "Filter Users", exact: true });
  await expect(d).toBeVisible();
  return d;
}
async function choose(p: Page, c: Locator, label: string) {
  await expect(c).toBeEnabled({ timeout: 10000 });
  await c.click();
  const opt = p
    .getByRole("option", { name: label, exact: true })
    .filter({ visible: true });
  await expect(opt).toBeVisible();
  await opt.click();
}
async function apply(d: Locator) {
  await d.getByRole("button", { name: "Apply Filters", exact: true }).click();
  await expect(d).toBeHidden();
}
async function summary(p: Page, label: string, value: number) {
  await expect
    .poll(
      async () => {
        const l = (await main(p).ariaSnapshot({ timeout: 3000 }))
          .split("\n")
          .map((x) => x.trim());
        return l.some(
          (x, i) =>
            x === `- paragraph: ${label}` &&
            [`- paragraph: ${value}`, `- paragraph: "${value}"`].includes(
              l[i + 1] || "",
            ),
        );
      },
      { timeout: 10000, message: `Summary ${label}` },
    )
    .toBe(true);
}

const btn = (d: Locator, label: string) =>
  d.getByRole("button", { name: label, exact: true });
const field = (d: Locator, label: string) =>
  d.getByRole("textbox", { name: label, exact: true });
async function add(p: Page) {
  await btn(main(p), "Add User").click();
  const d = p.getByRole("dialog", { name: "Add New User", exact: true });
  await expect(d).toBeVisible();
  return d;
}
async function cancel(d: Locator) {
  await btn(d, "Cancel").click();
  await expect(d).toBeHidden();
}
async function edit(p: Page, u: User) {
  const row = rows(p).filter({
    has: p.getByRole("cell", { name: u.email, exact: true }),
  });
  await expect(row).toHaveCount(1);
  await row
    .getByRole("button")
    .filter({ has: p.locator("svg.lucide-pencil") })
    .click();
  const d = p.getByRole("dialog").filter({ visible: true });
  await expect(d).toHaveCount(1);
  await expect(d).toBeVisible();
  await expect(field(d, "First Name *")).toHaveValue(u.firstName);
  console.log(
    "EDIT FORM CONTROLS:",
    await d
      .locator("input,button,[role=combobox]")
      .filter({ visible: true })
      .evaluateAll((es) =>
        es.map((e) => ({
          tag: e.tagName,
          id: e.id,
          type: e.getAttribute("type"),
          label: e.getAttribute("aria-label"),
          disabled: e.hasAttribute("disabled"),
          readonly: e.hasAttribute("readonly"),
        })),
      ),
  );
  return d;
}
const synthetic = () => ({
  firstName: "Automation",
  lastName: "User",
  email: `automation-${Date.now()}@example.com`,
});
async function fillIdentity(d: Locator, u: ReturnType<typeof synthetic>) {
  await field(d, "First Name *").fill(u.firstName);
  await field(d, "Last Name *").fill(u.lastName);
  await field(d, "Email *").fill(u.email);
}
async function role(p: Page, d: Locator) {
  await choose(p, d.getByRole("combobox").nth(0), "Branch manager");
}
async function warehouse(p: Page, d: Locator, label: string) {
  await btn(d, "Select warehouses").click();
  const check = p
    .getByRole("checkbox", { name: label, exact: true })
    .filter({ visible: true });
  const option = p
    .getByRole("option", { name: label, exact: true })
    .filter({ visible: true });
  const scoped = d.getByText(label, { exact: true }).filter({ visible: true });
  const nested = p
    .getByRole("dialog")
    .filter({ visible: true })
    .last()
    .getByText(label, { exact: true })
    .filter({ visible: true });
  await expect
    .poll(
      async () =>
        (await check.count()) +
        (await option.count()) +
        (await scoped.count()) +
        (await nested.count()),
      { timeout: 8000 },
    )
    .toBeGreaterThan(0);
  if ((await check.count()) === 1) await check.click();
  else if ((await option.count()) === 1) await option.click();
  else if ((await scoped.count()) === 1) await scoped.click();
  else {
    await expect(nested).toHaveCount(1);
    await nested.click();
  }
  await d.getByRole("heading", { name: "Add New User", exact: true }).click();
  await expect(d).toContainText(label);
}
async function reject(d: Locator, writes: Write[]) {
  await btn(d, "Create User").click();
  // Allow client validation and any attempted asynchronous request to settle.
  await d.page().waitForTimeout(700);
  expect(
    relevant(writes).length,
    "Invalid form must not issue a mutation",
  ).toBe(0);
  await expect(d).toBeVisible();
}
async function blocked(p: Page, writes: Write[], method: string, path: string) {
  await expect.poll(() => relevant(writes).length, { timeout: 10000 }).toBe(1);
  const w = relevant(writes)[0];
  expect(w.origin).toBe(new URL(p.url()).origin);
  expect(w.endpoint).toBe(path);
  expect(w.method).toBe(method);
  expect(w.payload).toBeTruthy();
  return w.payload as Record<string, unknown>;
}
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
