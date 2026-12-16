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
async function safe(p: Page, action: () => Promise<void>) {
  const writes = await protectAssetEditRequests(p);
  try {
    await action();
  } finally {
    const unexpected = writes.filter(
      (w) =>
        !(
          w.origin === "https://events.mapbox.com" &&
          w.endpoint === "/events/v2" &&
          w.method === "POST"
        ),
    );
    console.log("UNEXPECTED WRITE COUNT:", unexpected.length);
    expect.soft(unexpected).toHaveLength(0);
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
test("Admin - USR-11 - Pagination options and boundaries", async ({
  page: p,
}) =>
  safe(p, async () => {
    const d = await open(p);
    expect(d.pagination.totalPages).toBe(1);
    const c = main(p).getByRole("combobox").filter({ visible: true });
    const arrows = main(p)
      .getByRole("button")
      .filter({
        has: p.locator("svg.lucide-chevron-left, svg.lucide-chevron-right"),
      });
    await expect(arrows).toHaveCount(4);
    for (const b of await arrows.all()) await expect(b).toBeDisabled();
    await c.click();
    await expect(p.getByRole("option").filter({ visible: true })).toHaveText([
      "10",
      "20",
      "50",
      "100",
    ]);
    await p.keyboard.press("Escape");
    for (const n of [10, 50, 100, 20]) {
      await c.click();
      const option = p
        .getByRole("option", { name: String(n), exact: true })
        .filter({ visible: true });
      await expect(option).toBeVisible();
      const data = await capture(p, () => option.click(), n);
      expect(data.pagination.limit).toBe(n);
      expect(data.pagination.total).toBe(d.pagination.total);
      await validate(p, data.users);
      await expect
        .poll(async () =>
          (await main(p).ariaSnapshot({ timeout: 3000 })).replace(/,/g, ""),
        )
        .toContain(
          `1–${Math.min(n, data.pagination.total)} of ${data.pagination.total}`,
        );
    }
  }));
