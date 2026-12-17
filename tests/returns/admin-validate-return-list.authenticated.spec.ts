import { test, expect, type Page, type Response } from "@playwright/test";
import { openAssetList } from "../../helpers/asset-list-filter.helper";
import { protectAssetEditRequests } from "../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });
test.describe.configure({ timeout: 120000 });
const main = (p: Page) => p.getByRole("main");
const table = (p: Page) => main(p).getByRole("table").filter({ visible: true });
const rows = (p: Page) =>
  table(p)
    .locator("tbody tr")
    .filter({ has: p.locator("td:nth-child(8)") });
const search = (p: Page) => main(p).getByRole("searchbox");
const branch = (p: Page) => main(p).getByRole("combobox").first();
const headers = [
  "Customer / Vendor",
  "Type",
  "Filled Status",
  "Branch",
  "Truck",
  "Assets",
  "Confirmed By",
  "Confirmed At",
];
async function count(p: Page) {
  // Read the rendered accessibility text, including split label/count nodes.
  const screen = await main(p).ariaSnapshot();
  const match = screen.match(/Results\s*(\d+)\s*returns?/i);
  expect(match, `Results counter missing:\n${screen}`).not.toBeNull();
  return Number(match![1]);
}
async function snapshot(p: Page) {
  return (await rows(p).all()).length
    ? await rows(p).evaluateAll((rs) =>
        rs.map((r) =>
          Array.from(r.querySelectorAll("td")).map((c) =>
            (c.textContent ?? "").trim(),
          ),
        ),
      )
    : [];
}
type ReturnItem = {
  id: number;
  isVendorPickup: boolean;
  fillStatus: string;
  customer: { name: string } | null;
  warehouse: { name: string } | null;
  truck: { truckNumber: string } | null;
  confirmedBy: { name: string } | null;
  confirmedAt: string;
  assetsCount: number;
};
type ReturnList = {
  success: boolean;
  data: {
    items: ReturnItem[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
};
const listCache = new WeakMap<Page, ReturnList>();
async function open(p: Page) {
  await openAssetList(p);
  const responsePromise = p.waitForResponse(
    (r) => {
      const u = new URL(r.url());
      return (
        r.request().method() === "GET" &&
        u.origin === new URL(p.url()).origin &&
        u.pathname === "/api/proxy/truck-loads/returns" &&
        u.searchParams.get("page") === "1"
      );
    },
    { timeout: 20000 },
  );
  await p
    .getByRole("complementary")
    .getByRole("button", { name: "Returns", exact: true })
    .click();
  const response = await responsePromise;
  expect(response.status()).toBe(200);
  const body = (await response.json()) as ReturnList;
  expect(body.success).toBe(true);
  expect(Array.isArray(body.data.items)).toBe(true);
  listCache.set(p, body);
  await expect(p).toHaveURL(/view=Return\+List/);
  await expect(table(p)).toBeVisible();
  await expect(search(p)).toBeVisible();
  await expect.poll(async () => await rows(p).count()).toBeGreaterThan(0);
  const data = await snapshot(p);
  console.log("RETURN ROWS:", JSON.stringify(data));
  return data;
}
async function settle(p: Page, action: () => Promise<unknown>) {
  await action();
  // Allow search debounce; subsequent assertions retry against rendered state.
  await p.waitForTimeout(1000);
  await expect(table(p)).toBeVisible();
  await expect(main(p).getByText(/^Loading(?:.*)?$/i)).toHaveCount(0);
}
async function find(p: Page, value: string) {
  await settle(p, () => search(p).fill(value));
}
async function choose(p: Page, value: string) {
  await branch(p).click();
  await settle(p, () =>
    p.getByRole("option", { name: value, exact: true }).click(),
  );
  await expect(branch(p)).toContainText(value);
}
async function safe(p: Page, run: () => Promise<void>) {
  const writes = await protectAssetEditRequests(p);
  const pending: Promise<void>[] = [];
  const log = (r: Response) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith("/api/") || r.request().method() !== "GET")
      return;
    console.log("API:", r.status(), u.pathname + u.search);
    if (/return|pickup/i.test(u.pathname))
      pending.push(
        (async () => {
          console.log(
            "RETURN API BODY:",
            JSON.stringify(await r.json().catch(() => null)),
          );
        })(),
      );
  };
  p.on("response", log);
  try {
    await run();
  } catch (e) {
    console.log("FAILURE SCREEN:", await main(p).ariaSnapshot());
    throw e;
  } finally {
    p.off("response", log);
    await Promise.allSettled(pending);
    const unexpected = writes.filter(
      (w) =>
        !(
          w.origin === "https://events.mapbox.com" &&
          w.endpoint === "/events/v2" &&
          w.method === "POST"
        ),
    );
    console.log("UNEXPECTED WRITES:", JSON.stringify(unexpected));
    expect(unexpected).toHaveLength(0);
  }
}
/**
 * Test ID: RET-01
 * Role: Admin
 * Module: Returns
 * Objective: Verify RET-01 - Return List navigation using the explicit actions and assertions in this test.
 * Steps: Follow the RET-01 - Return List navigation flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - RET-01 - Return List navigation", async ({ page: p }) =>
  safe(p, async () => {
    await open(p);
    await expect(p).toHaveURL(/section=Returns/);
    await expect(
      main(p).getByText("Return List", { exact: true }),
    ).toBeVisible();
  }));
/**
 * Test ID: RET-02
 * Role: Admin
 * Module: Returns
 * Objective: Verify RET-02 - Table headers and controls using the explicit actions and assertions in this test.
 * Steps: Follow the RET-02 - Table headers and controls flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - RET-02 - Table headers and controls", async ({ page: p }) =>
  safe(p, async () => {
    await open(p);
    await expect(table(p).getByRole("columnheader")).toHaveText(headers);
    await expect(branch(p)).toContainText("All Branches");
    await expect(search(p)).toBeEnabled();
    await expect(main(p).getByRole("combobox").last()).toContainText("20");
  }));
/**
 * Test ID: RET-03
 * Role: Admin
 * Module: Returns
 * Objective: Verify RET-03 - Result count and record integrity using the explicit actions and assertions in this test.
 * Steps: Follow the RET-03 - Result count and record integrity flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - RET-03 - Result count and record integrity", async ({
  page: p,
}) =>
  safe(p, async () => {
    const data = await open(p);
    const total = await count(p);
    const api = listCache.get(p)!;
    expect(total).toBe(api.data.pagination.total);
    expect(data.length).toBe(api.data.items.length);
    expect(data.length).toBe(Math.min(total, api.data.pagination.limit));
    for (const item of api.data.items) {
      const expected = [
        item.customer?.name ?? "—",
        item.isVendorPickup ? "Vendor Pickup" : "Customer Return",
        item.fillStatus.charAt(0).toUpperCase() +
          item.fillStatus.slice(1).toLowerCase(),
        item.warehouse?.name ?? "—",
        item.truck?.truckNumber ?? "—",
        String(item.assetsCount),
        item.confirmedBy?.name ?? "—",
      ];
      expect(data.map((r) => r.slice(0, 7))).toContainEqual(expected);
    }
    for (const r of data) {
      expect(r).toHaveLength(8);
      expect(r[0]).not.toBe("");
      expect(r[1]).not.toBe("");
      expect(Number(r[5])).toBeGreaterThan(0);
      expect(Number.isInteger(Number(r[5]))).toBe(true);
      expect(Number.isFinite(Date.parse(r[7]))).toBe(true);
    }
  }));
/**
 * Test ID: RET-04
 * Role: Admin
 * Module: Returns
 * Objective: Verify RET-04 - Customer search using the explicit actions and assertions in this test.
 * Steps: Follow the RET-04 - Customer search flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - RET-04 - Customer search", async ({ page: p }) =>
  safe(p, async () => {
    const data = await open(p);
    const value = data[0][0];
    await find(p, value);
    await expect.poll(() => rows(p).count()).toBeGreaterThan(0);
    for (const r of await snapshot(p))
      expect(r[0].toLowerCase()).toContain(value.toLowerCase());
  }));
/**
 * Test ID: RET-05
 * Role: Admin
 * Module: Returns
 * Objective: Verify RET-05 - Truck search using the explicit actions and assertions in this test.
 * Steps: Follow the RET-05 - Truck search flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - RET-05 - Truck search", async ({ page: p }) =>
  safe(p, async () => {
    const data = await open(p);
    const value = data.find((r) => r[4] && !/^[-—]$/.test(r[4]))?.[4];
    expect(value, "Truck fixture required").toBeTruthy();
    await find(p, value!);
    await expect.poll(() => rows(p).count()).toBeGreaterThan(0);
    for (const r of await snapshot(p))
      expect(r[4].toLowerCase()).toContain(value!.toLowerCase());
  }));
/**
 * Test ID: RET-06
 * Role: Admin
 * Module: Returns
 * Objective: Verify RET-06 - Invalid search using the explicit actions and assertions in this test.
 * Steps: Follow the RET-06 - Invalid search flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - RET-06 - Invalid search", async ({ page: p }) =>
  safe(p, async () => {
    await open(p);
    await find(p, `NO-RETURN-${Date.now()}`);
    await expect(rows(p)).toHaveCount(0);
    await expect(
      main(p).getByText("No Data Available", { exact: true }),
    ).toBeVisible();
    console.log(
      "INVALID SEARCH: displayed rows",
      await rows(p).count(),
      "reported total",
      await count(p),
    );
    await expect
      .poll(() => count(p), {
        message: "Search result counter should reflect zero matching records",
      })
      .toBe(0);
  }));
/**
 * Test ID: RET-07
 * Role: Admin
 * Module: Returns
 * Objective: Verify RET-07 - Search reset using the explicit actions and assertions in this test.
 * Steps: Follow the RET-07 - Search reset flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - RET-07 - Search reset", async ({ page: p }) =>
  safe(p, async () => {
    const data = await open(p);
    const total = await count(p);
    await find(p, `NO-RETURN-${Date.now()}`);
    await expect(rows(p)).toHaveCount(0);
    await find(p, "");
    await expect.poll(() => snapshot(p)).toEqual(data);
    await expect.poll(() => count(p)).toBe(total);
  }));
/**
 * Test ID: RET-08
 * Role: Admin
 * Module: Returns
 * Objective: Verify RET-08 - Matching branch filter using the explicit actions and assertions in this test.
 * Steps: Follow the RET-08 - Matching branch filter flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - RET-08 - Matching branch filter", async ({ page: p }) =>
  safe(p, async () => {
    const data = await open(p);
    const value = data[0][3];
    await choose(p, value);
    await expect.poll(() => rows(p).count()).toBeGreaterThan(0);
    for (const r of await snapshot(p)) expect(r[3]).toBe(value);
  }));
/**
 * Test ID: RET-09
 * Role: Admin
 * Module: Returns
 * Objective: Verify RET-09 - Alternative branch and reset using the explicit actions and assertions in this test.
 * Steps: Follow the RET-09 - Alternative branch and reset flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - RET-09 - Alternative branch and reset", async ({ page: p }) =>
  safe(p, async () => {
    const data = await open(p);
    const total = await count(p);
    await branch(p).click();
    await expect(
      p.getByRole("option", { name: "All Branches", exact: true }),
    ).toBeVisible();
    await expect.poll(() => p.getByRole("option").count()).toBeGreaterThan(1);
    const options = await p.getByRole("option").allTextContents();
    console.log("BRANCH OPTIONS:", options);
    const value = options
      .map((x) => x.trim())
      .find((x) => x !== "All Branches" && !data.some((r) => r[3] === x));
    expect(value, "Alternative branch required").toBeTruthy();
    await settle(p, () =>
      p.getByRole("option", { name: value!, exact: true }).click(),
    );
    await expect(branch(p)).toContainText(value!);
    if (total === data.length) {
      await expect(rows(p)).toHaveCount(0);
      await expect.poll(() => count(p)).toBe(0);
    } else {
      for (const r of await snapshot(p)) expect(r[3]).toBe(value);
    }
    await choose(p, "All Branches");
    await expect.poll(() => snapshot(p)).toEqual(data);
    await expect.poll(() => count(p)).toBe(total);
  }));
/**
 * Test ID: RET-10
 * Role: Admin
 * Module: Returns
 * Objective: Verify RET-10 - Pagination boundaries using the explicit actions and assertions in this test.
 * Steps: Follow the RET-10 - Pagination boundaries flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - RET-10 - Pagination boundaries", async ({ page: p }) =>
  safe(p, async () => {
    await open(p);
    const total = await count(p);
    await expect
      .poll(() => main(p).ariaSnapshot())
      .toMatch(
        new RegExp(`1\\s*[–-]\\s*${Math.min(total, 20)}\\s+of\\s+${total}`),
      );
    const previous = main(p)
      .locator("button")
      .filter({ has: p.locator("svg.lucide-chevron-left") });
    const next = main(p)
      .locator("button")
      .filter({ has: p.locator("svg.lucide-chevron-right") });
    await expect(previous).toHaveCount(2);
    await expect(next).toHaveCount(2);
    for (const b of await previous.all()) await expect(b).toBeDisabled();
    for (const b of await next.all())
      if (total <= 20) await expect(b).toBeDisabled();
      else await expect(b).toBeEnabled();
    await main(p).getByRole("combobox").last().click();
    await expect(p.getByRole("option").first()).toBeVisible();
    console.log(
      "PAGE SIZE OPTIONS:",
      await p.getByRole("option").allTextContents(),
    );
    await p.keyboard.press("Escape");
  }));
