import { expect, type Page } from "@playwright/test";
import { openAssetList } from "./asset-list-filter.helper";
import { protectAssetEditRequests } from "./asset-edit.helper";

export const endpoint = "/api/proxy/warehouses";
export type Address = {
  addressId: number;
  contactName: string | null;
  street: string | null;
  street2: string | null;
  city: string | null;
  zip: string | null;
  stateName: string | null;
  countryName: string | null;
};
export type Warehouse = {
  id: number;
  externalId: number;
  name: string;
  code: string;
  address: Address | null;
};
export type Data = {
  warehouses: Warehouse[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  lastSyncedAt: string;
};
export const main = (p: Page) => p.getByRole("main");
export const table = (p: Page) => main(p).getByRole("table").filter({ visible: true });
export const search = (p: Page) => main(p).getByRole("searchbox");
export const combo = (p: Page) =>
  main(p).getByRole("combobox").filter({ visible: true });
export const rows = (p: Page) =>
  table(p)
    .locator("tbody tr")
    .filter({ has: p.locator("td:nth-child(4)") });
export const headers = ["Warehouse", "Code", "City", "Contact"];
export const values = (w: Warehouse) => [
  w.name,
  w.code,
  w.address?.city || "—",
  w.address?.contactName || "—",
];

export async function safe(p: Page, action: () => Promise<void>) {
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
export async function capture<T>(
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
export async function validateRows(p: Page, expected: Warehouse[]) {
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
export async function count(p: Page, total: number) {
  await expect
    .poll(
      async () =>
        (await main(p).ariaSnapshot({ timeout: 3000 })).replace(/,/g, ""),
      { timeout: 10000 },
    )
    .toMatch(new RegExp(`\\b${total}\\s+warehouses?\\b`, "i"));
}
export async function range(p: Page, total: number, size: number) {
  if (total > 0)
    await expect
      .poll(
        async () =>
          (await main(p).ariaSnapshot({ timeout: 3000 })).replace(/,/g, ""),
        { timeout: 10000 },
      )
      .toContain(`1–${Math.min(size, total)} of ${total}`);
}
export async function open(p: Page) {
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
export async function query(p: Page, data: Data, term: string) {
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
export async function size(p: Page, n: number) {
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
export async function detail(p: Page, choose: (w: Warehouse) => boolean = () => true) {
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
export async function field(p: Page, label: string, value: string) {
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
export async function address(p: Page, w: Warehouse) {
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
