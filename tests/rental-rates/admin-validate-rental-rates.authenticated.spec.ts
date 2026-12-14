import {
  test,
  expect,
  type Page,
  type Locator,
  type Response,
} from "@playwright/test";
import { openAssetList } from "../../helpers/asset-list-filter.helper";
import { protectAssetEditRequests } from "../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });
test.describe.configure({ timeout: 90000 });
type Writes = Awaited<ReturnType<typeof protectAssetEditRequests>>;
type AssetType = { id: number; name: string; code: string; active: boolean };
type Rate = {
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
type Customer = {
  customerId: number;
  customer: { name: string; displayName: string };
  overrideCount: number;
  lastUpdatedAt: string;
};
type CustomerData = {
  items: Customer[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};
const base = "/api/proxy/rental-rates";
const main = (p: Page) => p.getByRole("main");
const nav = (p: Page, name: string) =>
  p.getByRole("navigation").getByRole("button", { name, exact: true });
const rateRows = (p: Page) =>
  main(p)
    .getByRole("table")
    .locator("tbody tr")
    .filter({ has: p.locator("button:has(svg.lucide-pencil-line)") });
const money = (value: string) => `$${Number(value).toFixed(2)}`;
function dateLabel(value: string) {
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
function matches(r: Response, path: string) {
  return r.request().method() === "GET" && new URL(r.url()).pathname === path;
}
async function read<T>(r: Response): Promise<T> {
  expect(r.status()).toBe(200);
  const b = await r.json();
  expect(b.success).toBe(true);
  return b.data as T;
}
async function navigate(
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
async function rates(p: Page) {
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
async function customers(p: Page) {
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
function rateRow(p: Page, r: Rate) {
  return rateRows(p).filter({
    has: p.getByRole("cell", { name: r.assetType.name, exact: true }),
  });
}
function existing(data: Rate[]) {
  const r = data.find((x) => x.effectiveTo === null && x.assetType.active);
  if (!r) throw new Error("No active existing rental rate available");
  return r;
}
async function validateRates(p: Page, data: Rate[]) {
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
async function form(p: Page) {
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
async function schedule(p: Page, r: Rate) {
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
async function cancel(f: Awaited<ReturnType<typeof form>>) {
  await f.cancel.click();
  await expect(f.dialog).toBeHidden();
}
async function reject(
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
async function submit(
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
async function validateCustomers(p: Page, data: CustomerData) {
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

test("Admin - RR-01 - Rental Rates navigation", async ({ page }) => {
  const w = await protectAssetEditRequests(page);
  await rates(page);
  await customers(page);
  expect(w).toHaveLength(0);
});
test("Admin - RR-02 - Asset Type rate API and table", async ({ page }) => {
  const w = await protectAssetEditRequests(page);
  const { data } = await rates(page);
  await validateRates(page, data);
  expect(w).toHaveLength(0);
});
test("Admin - RR-03 - Rate name and code search", async ({ page }) => {
  const w = await protectAssetEditRequests(page);
  const { data, types } = await rates(page);
  const r =
    data.find((x) => x.assetType.name !== x.assetType.code) ?? existing(data);
  const search = main(page).getByRole("searchbox");
  for (const term of [r.assetType.name, r.assetType.code]) {
    await search.fill(term);
    const expected = types.filter((t) =>
      [t.name, t.code].some((v) =>
        v.toLowerCase().includes(term.toLowerCase()),
      ),
    );
    await expect(rateRows(page)).toHaveCount(expected.length);
    await expect(rateRow(page, r)).toBeVisible();
  }
  expect(w).toHaveLength(0);
});
test("Admin - RR-04 - Invalid search and reset", async ({ page }) => {
  const w = await protectAssetEditRequests(page);
  const { types } = await rates(page);
  const s = main(page).getByRole("searchbox");
  await s.fill(`NO-RATE-${Date.now()}`);
  await expect(rateRows(page)).toHaveCount(0);
  await s.fill("");
  await expect(rateRows(page)).toHaveCount(types.length);
  expect(w).toHaveLength(0);
});
test("Admin - RR-05 - Add rate eligibility and disabled state", async ({
  page,
}) => {
  const w = await protectAssetEditRequests(page);
  const { data, types } = await rates(page);
  const eligible = types.filter(
    (t) => t.active && !data.some((r) => r.assetTypeId === t.id),
  );
  await main(page)
    .getByRole("button", { name: "Add Rental Rate", exact: true })
    .click();
  const f = await form(page);
  const combo = f.dialog.getByRole("combobox");
  if (eligible.length === 0) {
    await expect(f.dialog).toContainText("No new Asset types");
    await expect(combo).toBeDisabled();
    await expect(f.rate).toBeDisabled();
    await expect(f.date).toBeDisabled();
    await expect(f.save).toBeDisabled();
  } else {
    await expect(combo).toBeEnabled();
    await combo.click();
    for (const t of eligible)
      await expect(
        page.getByRole("option", { name: t.name, exact: true }),
      ).toBeVisible();
    await page.keyboard.press("Escape");
  }
  await cancel(f);
  expect(w).toHaveLength(0);
});
test("Admin - RR-06 - Schedule form defaults and constraints", async ({
  page,
}) => {
  const w = await protectAssetEditRequests(page);
  const { data } = await rates(page);
  const f = await schedule(page, existing(data));
  await expect(f.rate).toHaveAttribute("type", "number");
  await expect(f.rate).toHaveAttribute("min", "0.01");
  await expect(f.rate).toHaveAttribute("step", "0.01");
  await expect(f.dialog).toContainText(
    "Scheduling a rate closes any currently open rate",
  );
  await cancel(f);
  expect(w).toHaveLength(0);
});
test("Admin - RR-07 - Mandatory rate", async ({ page }) => {
  const w = await protectAssetEditRequests(page);
  const { data } = await rates(page);
  await reject(page, await schedule(page, existing(data)), w);
});
test("Admin - RR-08 - Negative and zero rates rejected", async ({ page }) => {
  const w = await protectAssetEditRequests(page);
  const { data } = await rates(page);
  for (const value of ["-1", "0"]) {
    const f = await schedule(page, existing(data));
    await f.rate.fill(value);
    console.log(
      "RATE VALIDITY:",
      await f.rate.evaluate(
        (e) => (e as HTMLInputElement).validity.rangeUnderflow,
      ),
    );
    await reject(page, f, w);
  }
});
test("Admin - RR-09 - Minimum and decimal scheduling payloads", async ({
  page,
}) => {
  const w = await protectAssetEditRequests(page);
  const { data } = await rates(page);
  const r = existing(data);
  for (const value of ["0.01", "2.50"])
    await submit(page, await schedule(page, r), w, r, value);
});
test("Admin - RR-10 - Rate schedule cancel and reset", async ({ page }) => {
  const w = await protectAssetEditRequests(page);
  const { data } = await rates(page);
  const r = existing(data);
  const row = rateRow(page, r);
  const original = await row.getByRole("cell").allTextContents();
  let f = await schedule(page, r);
  const originalDate = await f.date.inputValue();
  await f.rate.fill("9.99");
  await cancel(f);
  f = await schedule(page, r);
  await expect(f.date).toHaveValue(originalDate);
  await f.rate.fill("8.88");
  await f.close.click();
  await expect(f.dialog).toBeHidden();
  await expect(row.getByRole("cell")).toHaveText(original);
  expect(w).toHaveLength(0);
});
test("Admin - RR-11 - Rate history action", async ({ page }) => {
  const w = await protectAssetEditRequests(page);
  const { data } = await rates(page);
  const r = data.find((x) => x.previousRate !== null);
  if (!r) throw new Error("No historical rate fixture available");
  const before = await page.locator("body").ariaSnapshot();
  await rateRow(page, r).locator("button:has(svg.lucide-history)").click();
  await expect
    .poll(async () => await page.locator("body").ariaSnapshot())
    .not.toBe(before);
  const after = await page.locator("body").ariaSnapshot();
  console.log("RATE HISTORY:", after);
  await test
    .info()
    .attach("rate-history", { body: after, contentType: "text/plain" });
  await expect(
    page
      .getByText(/history/i)
      .filter({ visible: true })
      .first(),
  ).toBeVisible();
  expect(w).toHaveLength(0);
});
test("Admin - RR-12 - Customer rate listing and API consistency", async ({
  page,
}) => {
  const w = await protectAssetEditRequests(page);
  const data = await customers(page);
  await validateCustomers(page, data);
  expect(w).toHaveLength(0);
});
test("Admin - RR-13 - Customer selector inspection and cancel", async ({
  page,
}) => {
  const w = await protectAssetEditRequests(page);
  await customers(page);
  const button = main(page).getByRole("button", {
    name: "Search customers…",
    exact: true,
  });
  await button.click();
  const input = page
    .getByRole("textbox")
    .or(page.getByRole("searchbox"))
    .filter({ visible: true });
  await expect(input.first()).toBeVisible();
  console.log("CUSTOMER SELECTOR:", await page.locator("body").ariaSnapshot());
  await page.keyboard.press("Escape");
  expect(w).toHaveLength(0);
});
test("Admin - RR-14 - Existing customer override details", async ({ page }) => {
  const w = await protectAssetEditRequests(page);
  const data = await customers(page);
  const c = data.items[0];
  if (!c) throw new Error("No customer override fixture available");
  const responses: unknown[] = [];
  const pending: Promise<void>[] = [];
  const listener = (r: Response) => {
    if (
      new URL(r.url()).pathname.startsWith("/api/proxy/") &&
      r.request().method() === "GET"
    )
      pending.push(
        (async () => {
          let body: unknown;
          try {
            body = await r.json();
          } catch {
            body = "Non-JSON";
          }
          responses.push({
            endpoint: new URL(r.url()).pathname,
            status: r.status(),
            body,
          });
        })(),
      );
  };
  page.on("response", listener);
  try {
    const row = main(page)
      .getByRole("row")
      .filter({
        has: page.getByRole("cell", {
          name: c.customer.displayName,
          exact: true,
        }),
      });
    await expect(row).toHaveCount(1);
    await row.click();
    await expect
      .poll(async () => await page.locator("body").ariaSnapshot())
      .toContain(c.customer.displayName);
    await expect
      .poll(async () => await page.locator("body").ariaSnapshot(), {
        timeout: 10000,
      })
      .toMatch(
        /(?:Rate Per Day|Current Rate|Default Rate|Override Rate|Asset Type)/i,
      );
    console.log(
      "CUSTOMER OVERRIDE DETAILS:",
      await page.locator("body").ariaSnapshot(),
    );
  } finally {
    page.off("response", listener);
    await Promise.allSettled(pending);
    console.log("CUSTOMER DETAIL API:", JSON.stringify(responses, null, 2));
  }
  expect(w).toHaveLength(0);
});
