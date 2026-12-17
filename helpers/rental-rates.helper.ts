import {
  test,
  expect,
  type Page,
  type Response,
} from "@playwright/test";
import { openAssetList } from "./asset-list-filter.helper";
import { protectAssetEditRequests } from "./asset-edit.helper";

export type Writes = Awaited<ReturnType<typeof protectAssetEditRequests>>;
export type AssetType = { id: number; name: string; code: string; active: boolean };
export type Rate = {
  id: number;
  assetTypeId: number;
  ratePerDay: string;
  effectiveFrom: string;
  effectiveTo: string | null;
  assetType: AssetType;
  previousRate: {
    ratePerDay: string;
    effectiveFrom: string;
    effectiveTo: string | null;
  } | null;
};
export type Customer = {
  customerId: number;
  customer: { name: string; displayName: string };
  overrideCount: number;
  lastUpdatedAt: string;
};
export type CustomerData = {
  items: Customer[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};
export const base = "/api/proxy/rental-rates";
export const main = (p: Page) => p.getByRole("main");
export const nav = (p: Page, name: string) =>
  p.getByRole("navigation").getByRole("button", { name, exact: true });
export const rateRows = (p: Page) =>
  main(p)
    .getByRole("table")
    .locator("tbody tr")
    .filter({ has: p.locator("button:has(svg.lucide-pencil-line)") });
export const money = (value: string) => `$${Number(value).toFixed(2)}`;
export function dateLabel(value: string) {
  const d = new Date(value);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  })
    .format(d)
    .replace(/,/g, "");
}
export function matches(r: Response, path: string) {
  return r.request().method() === "GET" && new URL(r.url()).pathname === path;
}
export async function read<T>(r: Response): Promise<T> {
  expect(r.status()).toBe(200);
  const b = await r.json();
  expect(b.success).toBe(true);
  return b.data as T;
}
export async function navigate(
  p: Page,
  section: "Asset Type Rental Rates" | "Customer Rental Rates",
) {
  await openAssetList(p);
  if (!(await nav(p, section).isVisible()))
    await nav(p, "Rental Rates").click();
  await expect(nav(p, section)).toBeVisible();
  await nav(p, section).click();
  await expect(
    p.getByRole("heading", { name: section, exact: true }),
  ).toBeVisible();
  await expect(main(p).getByRole("table")).toBeVisible({ timeout: 15000 });
}
export async function rates(p: Page) {
  // Register before navigation; distinguish the management list from other endpoints.
  const response = p.waitForResponse((r) => matches(r, base), {
    timeout: 30000,
  });
  const types = p.waitForResponse(
    (r) =>
      matches(r, "/api/proxy/asset-types") &&
      !new URL(r.url()).searchParams.has("active"),
    { timeout: 30000 },
  );
  const [r, t] = await Promise.all([
    response,
    types,
    navigate(p, "Asset Type Rental Rates"),
  ]);
  const data = await read<Rate[]>(r);
  const all = await read<{ items: AssetType[] }>(t);
  expect(Array.isArray(data)).toBe(true);
  expect(Array.isArray(all.items)).toBe(true);
  await expect(rateRows(p)).toHaveCount(all.items.length);
  console.log("RATE API:", JSON.stringify(data));
  return { data, types: all.items };
}
export async function customers(p: Page) {
  const [r] = await Promise.all([
    p.waitForResponse((r) => matches(r, `${base}/customers`), {
      timeout: 30000,
    }),
    navigate(p, "Customer Rental Rates"),
  ]);
  const data = await read<CustomerData>(r);
  expect(Array.isArray(data.items)).toBe(true);
  await expect(
    main(p).getByRole("button", { name: "Search customers…", exact: true }),
  ).toBeEnabled();
  console.log("CUSTOMERS API:", JSON.stringify(data));
  return data;
}
export function rateRow(p: Page, r: Rate) {
  return rateRows(p).filter({
    has: p.getByRole("cell", { name: r.assetType.name, exact: true }),
  });
}
export function existing(data: Rate[]) {
  const r = data.find((x) => x.effectiveTo === null && x.assetType.active);
  if (!r) throw new Error("No active existing rental rate available");
  return r;
}
export async function validateRates(p: Page, data: Rate[]) {
  await expect(main(p).getByRole("columnheader")).toHaveText([
    "Asset Type",
    "Code",
    "Current Rate/Day",
    "Effective From",
    "Status",
    "Actions",
  ]);
  expect(new Set(data.map((x) => x.assetTypeId)).size).toBe(data.length);
  for (const r of data) {
    const row = rateRow(p, r);
    await expect(row).toHaveCount(1);
    await expect(row.getByRole("cell")).toHaveText([
      r.assetType.name,
      r.assetType.code,
      money(r.ratePerDay),
      dateLabel(r.effectiveFrom),
      r.assetType.active ? "Active" : "Inactive",
      "",
    ]);
    await expect(
      row.locator("button:has(svg.lucide-pencil-line)"),
    ).toBeEnabled();
    await expect(row.locator("button:has(svg.lucide-history)")).toBeEnabled();
  }
}
export async function form(p: Page) {
  const dialog = p.getByRole("dialog", {
    name: "Schedule Rental Rate",
    exact: true,
  });
  await expect(dialog).toBeVisible();
  return {
    dialog,
    rate: dialog.locator("#rate-per-day"),
    date: dialog.getByPlaceholder("MM/DD/YYYY"),
    save: dialog.getByRole("button", { name: "Schedule Rate", exact: true }),
    cancel: dialog.getByRole("button", { name: "Cancel", exact: true }),
    close: dialog.getByRole("button", { name: "Close", exact: true }),
  };
}
export async function schedule(p: Page, r: Rate) {
  const row = rateRow(p, r);
  await expect(row).toHaveCount(1);
  await row.locator("button:has(svg.lucide-pencil-line)").click();
  const f = await form(p);
  await expect(
    f.dialog.getByText(r.assetType.name, { exact: true }),
  ).toBeVisible();
  await expect(f.rate).toBeEditable();
  await expect(f.rate).toHaveValue("");
  await expect(f.date).toHaveValue(/^\d{2}\/\d{2}\/\d{4}$/);
  return f;
}
export async function cancel(f: Awaited<ReturnType<typeof form>>) {
  await f.cancel.click();
  await expect(f.dialog).toBeHidden();
}
export async function reject(
  p: Page,
  f: Awaited<ReturnType<typeof form>>,
  writes: Writes,
) {
  const start = writes.length;
  if (await f.save.isEnabled()) await f.save.click();
  await p.waitForTimeout(1500);
  console.log(
    "INVALID RATE FORM:",
    await f.dialog.ariaSnapshot(),
    "WRITES:",
    JSON.stringify(writes.slice(start)),
  );
  expect.soft(writes.slice(start)).toHaveLength(0);
  await expect.soft(f.dialog).toBeVisible();
  if (await f.dialog.isVisible()) await cancel(f);
}
export async function submit(
  p: Page,
  f: Awaited<ReturnType<typeof form>>,
  writes: Writes,
  r: Rate,
  amount: string,
) {
  await f.rate.fill(amount);
  const [m, d, y] = (await f.date.inputValue()).split("/");
  const iso = `${y}-${m}-${d}`;
  const start = writes.length;
  await f.save.click();
  await expect
    .poll(() => writes.length, {
      timeout: 8000,
      message: "Expected a blocked rate scheduling request",
    })
    .toBeGreaterThan(start);
  const captured = writes.slice(start);
  console.log("RATE SCHEDULING WRITES:", JSON.stringify(captured, null, 2));
  await test.info().attach("rate-scheduling-writes", {
    body: JSON.stringify(captured, null, 2),
    contentType: "application/json",
  });
  // Provisional mutation contract: verify against actual runtime capture before classifying a mismatch.
  expect(captured).toHaveLength(1);
  const w = captured[0];
  expect.soft(w.origin).toBe(new URL(p.url()).origin);
  expect.soft(w.method).toBe("POST");
  expect.soft(w.endpoint).toBe(base);
  const payload = w.payload as Record<string, unknown>;
  expect.soft(payload.assetTypeId).toBe(r.assetTypeId);
  expect.soft(Number(payload.ratePerDay)).toBe(Number(amount));
  expect.soft(String(payload.effectiveFrom).slice(0, 10)).toBe(iso);
  if (await f.dialog.isVisible()) await cancel(f);
}
export async function validateCustomers(p: Page, data: CustomerData) {
  await expect(main(p).getByRole("columnheader")).toHaveText([
    "Customer",
    "Overrides",
    "Last Updated",
  ]);
  for (const c of data.items) {
    const row = main(p)
      .getByRole("row")
      .filter({
        has: p.getByRole("cell", { name: c.customer.displayName, exact: true }),
      });
    await expect(row).toHaveCount(1);
    await expect(row.getByRole("cell")).toHaveText([
      c.customer.displayName,
      String(c.overrideCount),
      dateLabel(c.lastUpdatedAt),
    ]);
  }
  if (data.pagination.totalPages === 1 && data.pagination.total > 0)
    await expect(main(p)).toContainText(
      new RegExp(`1[–-]${data.pagination.total} of ${data.pagination.total}`),
    );
}
