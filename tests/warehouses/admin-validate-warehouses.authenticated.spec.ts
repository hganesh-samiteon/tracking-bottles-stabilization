import { test, expect, type Page } from "@playwright/test";
import { openAssetList } from "../../helpers/asset-list-filter.helper";
import { protectAssetEditRequests } from "../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(90000);
const endpoint = "/api/proxy/warehouses";
type Address = {
  addressId: number;
  contactName: string | null;
  street: string | null;
  street2: string | null;
  city: string | null;
  zip: string | null;
  stateName: string | null;
  countryName: string | null;
};
type Warehouse = {
  id: number;
  externalId: number;
  name: string;
  code: string;
  address: Address | null;
};
type Data = {
  warehouses: Warehouse[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  lastSyncedAt: string;
};
const main = (p: Page) => p.getByRole("main");
const table = (p: Page) => main(p).getByRole("table").filter({ visible: true });
const search = (p: Page) => main(p).getByRole("searchbox");
const combo = (p: Page) =>
  main(p).getByRole("combobox").filter({ visible: true });
const rows = (p: Page) =>
  table(p)
    .locator("tbody tr")
    .filter({ has: p.locator("td:nth-child(4)") });
const headers = ["Warehouse", "Code", "City", "Contact"];
const values = (w: Warehouse) => [
  w.name,
  w.code,
  w.address?.city || "—",
  w.address?.contactName || "—",
];

async function safe(p: Page, action: () => Promise<void>) {
  const writes = await protectAssetEditRequests(p);
  try {
    await action();
  } catch (e) {
    console.log(
      "FAILURE SCREEN:",
      await main(p)
        .ariaSnapshot({ timeout: 3000 })
        .catch(() => "Unavailable"),
    );
    throw e;
  } finally {
    const unexpected = writes.filter(
      (w) =>
        !(
          w.origin === "https://events.mapbox.com" &&
          w.endpoint === "/events/v2" &&
          w.method === "POST"
        ),
    );
    console.log("UNEXPECTED WRITES:", JSON.stringify(unexpected));
    expect.soft(unexpected).toHaveLength(0);
  }
}
async function capture<T>(
  p: Page,
  path: string,
  action: () => Promise<unknown>,
  predicate: (q: URLSearchParams) => boolean = () => true,
): Promise<T> {
  const pending = p.waitForResponse(
    (r) => {
      const u = new URL(r.url());
      return (
        r.request().method() === "GET" &&
        u.origin === new URL(p.url()).origin &&
        u.pathname === path &&
        predicate(u.searchParams)
      );
    },
    { timeout: 20000 },
  );
  const [r] = await Promise.all([pending, action()]);
  expect(r.status()).toBe(200);
  const body = await r.json();
  expect(body.success).toBe(true);
  console.log(
    "WAREHOUSE API:",
    new URL(r.url()).pathname + new URL(r.url()).search,
    JSON.stringify(body.data.pagination || { id: body.data.id }),
  );
  return body.data as T;
}
async function validateRows(p: Page, expected: Warehouse[]) {
  await expect(table(p)).toBeVisible();
  await expect(rows(p)).toHaveCount(expected.length);
  await expect
    .poll(
      async () =>
        rows(p).evaluateAll((rs) =>
          rs.map((r) =>
            Array.from(r.querySelectorAll("td")).map((c) =>
              (c.textContent || "").trim(),
            ),
          ),
        ),
      { timeout: 10000 },
    )
    .toEqual(expected.map(values));
}
async function count(p: Page, total: number) {
  await expect
    .poll(
      async () =>
        (await main(p).ariaSnapshot({ timeout: 3000 })).replace(/,/g, ""),
      { timeout: 10000 },
    )
    .toMatch(new RegExp(`\\b${total}\\s+warehouses?\\b`, "i"));
}
async function range(p: Page, total: number, size: number) {
  if (total > 0)
    await expect
      .poll(
        async () =>
          (await main(p).ariaSnapshot({ timeout: 3000 })).replace(/,/g, ""),
        { timeout: 10000 },
      )
      .toContain(`1–${Math.min(size, total)} of ${total}`);
}
async function open(p: Page) {
  await openAssetList(p);
  const data = await capture<Data>(
    p,
    endpoint,
    () =>
      p
        .getByRole("complementary")
        .getByRole("button", { name: "Warehouses", exact: true })
        .click(),
    (q) => q.get("page") === "1" && q.get("limit") === "20",
  );
  await expect(search(p)).toBeVisible();
  expect(data.warehouses.length).toBeGreaterThan(0);
  expect(data.pagination.page).toBe(1);
  await validateRows(p, data.warehouses);
  return data;
}
async function query(p: Page, data: Data, term: string) {
  // Current fixture fits one page. No assumption about server/client filtering.
  expect(data.warehouses.length).toBe(data.pagination.total);
  const expected = data.warehouses.filter((w) =>
    [w.name, w.code].some((v) => v.toLowerCase().includes(term.toLowerCase())),
  );
  await search(p).fill(term);
  await expect(search(p)).toHaveValue(term);
  await validateRows(p, expected);
  console.log("SEARCH:", term, "MATCHES:", expected.length);
  return expected;
}
async function size(p: Page, n: number) {
  await combo(p).click();
  const option = p.getByRole("option", { name: String(n), exact: true });
  await expect(option).toBeVisible();
  const d = await capture<Data>(
    p,
    endpoint,
    () => option.click(),
    (q) => q.get("page") === "1" && q.get("limit") === String(n),
  );
  await validateRows(p, d.warehouses);
  await range(p, d.pagination.total, n);
  return d;
}
async function detail(p: Page, choose: (w: Warehouse) => boolean = () => true) {
  const d = await open(p);
  const listed = d.warehouses.find(choose);
  if (!listed) throw new Error("Required warehouse fixture is not available");
  const row = rows(p).filter({
    has: p
      .locator("td:first-child")
      .and(p.getByRole("cell", { name: listed.name, exact: true })),
  });
  await expect(row).toHaveCount(1);
  const w = await capture<Warehouse>(p, `${endpoint}/${listed.id}`, () =>
    row.locator("td:first-child").click({ timeout: 10000 }),
  );
  expect(w).toMatchObject(listed);
  await expect(
    main(p).getByRole("heading", { name: w.name, exact: true }),
  ).toBeVisible();
  await expect(
    main(p).getByText("Warehouse Info", { exact: true }),
  ).toBeVisible();
  return { w, d };
}
async function field(p: Page, label: string, value: string) {
  // The inspected details expose consecutive paragraph label/value pairs.
  await expect
    .poll(
      async () => {
        const lines = (await main(p).ariaSnapshot({ timeout: 3000 }))
          .split("\n")
          .map((x) => x.trim());
        return lines.some(
          (line, i) =>
            line === `- paragraph: ${label}` &&
            [`- paragraph: ${value}`, `- paragraph: "${value}"`].includes(
              lines[i + 1] || "",
            ),
        );
      },
      { timeout: 10000, message: `Warehouse field ${label}: ${value}` },
    )
    .toBe(true);
}
async function address(p: Page, w: Warehouse) {
  const a = w.address;
  expect(a).not.toBeNull();
  const parts = [
    a?.street,
    a?.street2,
    a?.city,
    a?.stateName,
    a?.zip,
    a?.countryName,
  ].filter((v): v is string => Boolean(v));
  expect(parts.length).toBeGreaterThan(0);
  // Validate every address component in the same paragraph, not across the screen.
  await expect
    .poll(
      async () =>
        main(p)
          .locator("p")
          .evaluateAll(
            (ps, vals) =>
              ps.some((el) =>
                vals.every((v) => (el.textContent || "").includes(v)),
              ),
            parts,
          ),
      { timeout: 10000 },
    )
    .toBe(true);
}

test("Admin - WH-01 - Warehouses navigation", async ({ page: p }) =>
  safe(p, async () => {
    await open(p);
    expect(new URL(p.url()).searchParams.get("view")).toBe("Warehouses");
    await expect(
      p
        .getByRole("banner")
        .getByRole("heading", { name: "Warehouses", exact: true }),
    ).toBeVisible();
  }));
test("Admin - WH-02 - Listing headers and controls", async ({ page: p }) =>
  safe(p, async () => {
    await open(p);
    await expect(table(p).getByRole("columnheader")).toHaveText(headers);
    await expect(search(p)).toHaveAttribute(
      "placeholder",
      /Search by name or code/,
    );
    await expect(combo(p)).toBeEnabled();
    await expect(
      main(p).getByRole("button", { name: "Sync", exact: true }),
    ).toBeEnabled();
  }));
test("Admin - WH-03 - Warehouse list API contract and UI mapping", async ({
  page: p,
}) =>
  safe(p, async () => {
    const d = await open(p);
    expect(new Set(d.warehouses.map((w) => w.id)).size).toBe(
      d.warehouses.length,
    );
    expect(d.warehouses.length).toBe(
      Math.min(d.pagination.total, d.pagination.limit),
    );
    expect(d.pagination.totalPages).toBe(
      Math.ceil(d.pagination.total / d.pagination.limit),
    );
    for (const w of d.warehouses) {
      expect(w.id).toBeGreaterThan(0);
      expect(w.name.trim()).not.toBe("");
      expect(w.code.trim()).not.toBe("");
    }
  }));
test("Admin - WH-04 - Count and last synced date", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    await count(p, d.pagination.total);
    const date = await p.evaluate(
      (v) =>
        new Date(v)
          .toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })
          .replace(/,/g, ""),
      d.lastSyncedAt,
    );
    await expect
      .poll(async () => (await main(p).ariaSnapshot()).replace(/,/g, ""))
      .toContain(`Last Synced At: ${date}`);
  }));
test("Admin - WH-05 - Name search", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    const w = d.warehouses.find(
      (x) => x.name.toLowerCase() !== x.code.toLowerCase(),
    )!;
    expect(w).toBeTruthy();
    const result = await query(p, d, w.name);
    expect(result.some((x) => x.id === w.id)).toBe(true);
  }));
test("Admin - WH-06 - Code search", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    const w = d.warehouses.find(
      (x) => !x.name.toLowerCase().includes(x.code.toLowerCase()),
    )!;
    expect(w).toBeTruthy();
    const result = await query(p, d, w.code);
    expect(result.some((x) => x.id === w.id)).toBe(true);
  }));
test("Admin - WH-07 - Invalid search and empty result", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    expect(await query(p, d, `NO-WAREHOUSE-${Date.now()}`)).toHaveLength(0);
    await expect(
      main(p).getByText(
        /No Data Available|No warehouses found|No results found/i,
      ),
    ).toBeVisible();
    await count(p, 0);
  }));
test("Admin - WH-08 - Search reset", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    await query(p, d, d.warehouses[0].name);
    await query(p, d, "");
    await count(p, d.pagination.total);
    await range(p, d.pagination.total, d.pagination.limit);
  }));
test("Admin - WH-09 - Single-page pagination boundaries", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    expect(d.pagination.totalPages).toBe(1);
    await range(p, d.pagination.total, d.pagination.limit);
    const arrows = main(p)
      .getByRole("button")
      .filter({
        has: p.locator("svg.lucide-chevron-left, svg.lucide-chevron-right"),
      });
    await expect(arrows).toHaveCount(4);
    for (const b of await arrows.all()) await expect(b).toBeDisabled();
  }));
test("Admin - WH-10 - Page size options and changes", async ({ page: p }) =>
  safe(p, async () => {
    const initial = await open(p);
    await combo(p).click();
    const options = p.getByRole("option").filter({ visible: true });
    await expect(options).toHaveText(["10", "20", "50", "100"]);
    await p.keyboard.press("Escape");
    await expect(options).toHaveCount(0);
    for (const n of [10, 50, 100, 20]) {
      const d = await size(p, n);
      expect(d.pagination.limit).toBe(n);
      expect(d.pagination.total).toBe(initial.pagination.total);
      expect(d.warehouses.length).toBe(Math.min(n, d.pagination.total));
    }
  }));
test("Admin - WH-11 - Details navigation and API consistency", async ({
  page: p,
}) =>
  safe(p, async () => {
    const { w } = await detail(p);
    expect(new URL(p.url()).searchParams.get("warehouseId")).toBe(String(w.id));
    await expect(
      main(p).getByRole("button", { name: "Back", exact: true }),
    ).toBeVisible();
    await expect(search(p)).toBeHidden();
  }));
test("Admin - WH-12 - Warehouse identity and contact mapping", async ({
  page: p,
}) =>
  safe(p, async () => {
    const { w } = await detail(p);
    await field(p, "Name", w.name);
    await field(p, "Code", w.code);
    await field(p, "Contact Name", w.address?.contactName || "—");
  }));
test("Admin - WH-13 - Standard address formatting", async ({ page: p }) =>
  safe(p, async () => {
    const { w } = await detail(
      p,
      (x) => !!x.address?.street && !x.address.street2,
    );
    await address(p, w);
  }));
test("Admin - WH-14 - Secondary street address formatting", async ({
  page: p,
}) =>
  safe(p, async () => {
    const { w } = await detail(p, (x) => !!x.address?.street2);
    await address(p, w);
    console.log("SECONDARY ADDRESS VERIFIED:", w.name);
  }));
test("Admin - WH-15 - Read-only list and detail controls", async ({
  page: p,
}) =>
  safe(p, async () => {
    await open(p);
    await expect(
      main(p).getByRole("button", {
        name: /^(Add|Create|Edit|Delete|Remove)(\s|$)/i,
      }),
    ).toHaveCount(0);
    await expect(
      main(p).getByRole("button", { name: "Sync", exact: true }),
    ).toBeEnabled();
    // Navigate again from dashboard so the detail helper has the same initial state.
    await detail(p);
    await expect(
      main(p).getByRole("button", {
        name: /^(Add|Create|Edit|Delete|Remove|Sync)(\s|$)/i,
      }),
    ).toHaveCount(0);
    await expect(main(p).getByRole("tab")).toHaveCount(0);
  }));
test("Admin - WH-16 - Back navigation and list restoration", async ({
  page: p,
}) =>
  safe(p, async () => {
    const { d } = await detail(p);
    await main(p).getByRole("button", { name: "Back", exact: true }).click();
    await expect(search(p)).toBeVisible();
    await validateRows(p, d.warehouses);
    await count(p, d.pagination.total);
    expect(new URL(p.url()).searchParams.get("warehouseId")).toBeNull();
  }));
