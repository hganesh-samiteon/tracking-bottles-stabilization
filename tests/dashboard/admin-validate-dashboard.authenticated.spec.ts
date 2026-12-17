import { test, expect, type Page } from "@playwright/test";
import { protectAssetEditRequests } from "../../helpers/asset-edit.helper";
test.use({ serviceWorkers: "block" });
const endpoint = "/api/proxy/reports/dashboard/summary";
type Count = { status: string; count: number };
type Delivery = {
  range: string;
  total: number;
  changePct: number;
  buckets: { label: string; date: string; count: number }[];
};
type Asset = {
  range: string;
  total: number;
  changePct: number;
  statuses: Count[];
};
type Summary = {
  date: string;
  warehouseIds: number[];
  statuses: Count[];
  deliveriesTrend: Delivery[];
  assetTrends: Asset[];
  fillStatus: { full: number; empty: number };
  fillStatusByProduct: {
    productId: number;
    name: string;
    full: number;
    empty: number;
  }[];
};
const main = (p: Page) => p.getByRole("main");
const combo = (p: Page, i: number) => main(p).getByRole("combobox").nth(i);
const chart = (p: Page, i: number) => main(p).getByRole("application").nth(i);
const ranges = ["7d", "30d", "90d"];
async function safe(p: Page, fn: () => Promise<void>) {
  const blocked = await protectAssetEditRequests(p);
  try {
    await fn();
  } finally {
    const writes = blocked.filter(
      (w) =>
        !(
          w.method === "POST" &&
          w.origin === "https://events.mapbox.com" &&
          w.endpoint === "/events/v2"
        ),
    );
    console.log(
      "UNEXPECTED WRITES:",
      writes.map((w) => ({ method: w.method, endpoint: w.endpoint })),
    );
    expect.soft(writes).toEqual([]);
  }
}
async function capture(
  p: Page,
  action: () => Promise<unknown>,
  predicate: (u: URL) => boolean = () => true,
) {
  const pending = p.waitForResponse(
    (r) => {
      const u = new URL(r.url());
      return (
        u.pathname === endpoint &&
        r.request().method() === "GET" &&
        predicate(u)
      );
    },
    { timeout: 25000 },
  );
  const [r] = await Promise.all([pending, action()]);
  expect(r.status()).toBe(200);
  const b = await r.json();
  expect(b.success).toBe(true);
  const d = b.data as Summary;
  console.log("DASHBOARD SUMMARY:", {
    warehouseIds: d.warehouseIds,
    orders: d.statuses,
    fill: d.fillStatus,
  });
  return d;
}
async function ready(p: Page) {
  await expect(
    main(p).getByText("Today's Order Summary", { exact: true }),
  ).toBeVisible();
  await expect(main(p).getByRole("combobox")).toHaveCount(3);
  await expect(main(p).getByRole("application")).toHaveCount(4);
}
async function open(p: Page) {
  const d = await capture(p, () => p.goto("/dashboard"));
  await ready(p);
  return d;
}
async function choose(p: Page, i: number, label: string) {
  await combo(p, i).click();
  await p.getByRole("option", { name: label, exact: true }).click();
  await expect(combo(p, i)).toContainText(label);
}
async function orderMapping(p: Page, d: Summary) {
  const keys = [
    "OPEN",
    "OUT_FOR_DELIVERY",
    "DELIVERED",
    "PARTIAL_DELIVERED",
    "DELIVERY_FAILED",
    "CANCELLED",
  ];
  const t = main(p).getByRole("table");
  await expect(t.getByRole("columnheader")).toHaveText([
    "",
    "Open",
    "Out for Delivery",
    "Delivered",
    "Partial Delivered",
    "Delivery Failed",
    "CANCELLED",
  ]);
  const values = keys.map((k) => {
    const s = d.statuses.find((v) => v.status === k);
    expect(s, `Missing API status ${k}`).toBeDefined();
    return String(s!.count);
  });
  await expect(
    t
      .getByRole("row")
      .filter({ has: p.getByRole("cell", { name: "Count", exact: true }) })
      .getByRole("cell"),
  ).toHaveText(["Count", ...values]);
}
async function fillMapping(p: Page, d: Summary) {
  const { full, empty } = d.fillStatus;
  await expect(
    main(p).getByText(`${full + empty} total`, { exact: true }),
  ).toHaveCount(2);
  await expect(main(p)).toContainText(
    new RegExp(`Full:\\s*${full}\\s*Empty:\\s*${empty}(?!\\d)`),
  );
  for (const x of d.fillStatusByProduct) {
    await expect(main(p).getByText(x.name, { exact: true })).toBeVisible();
    await expect(
      main(p)
        .getByText(
          new RegExp(
            `^Total\\s+${x.full + x.empty}\\s*·\\s*Full\\s+${x.full}\\s*·\\s*Empty\\s+${x.empty}$`,
          ),
        )
        .first(),
    ).toBeVisible();
  }
}
async function deliveryLabels(p: Page, d: Summary, range: string) {
  const t = d.deliveriesTrend.find((x) => x.range === range)!;
  expect(t).toBeDefined();
  await expect(chart(p, 3)).toBeVisible();
  for (const b of t.buckets) await expect(chart(p, 3)).toContainText(b.label);
}
/**
 * Test ID: DASH-01
 * Role: Admin
 * Module: Dashboard
 * Objective: Verify DASH-01 - Navigation and defaults using the explicit actions and assertions in this test.
 * Steps: Follow the DASH-01 - Navigation and defaults flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - DASH-01 - Navigation and defaults", async ({ page: p }) =>
  safe(p, async () => {
    await open(p);
    await expect(
      p.getByRole("heading", { name: "Dashboard", exact: true }),
    ).toBeVisible();
    for (const label of [
      "Assets Overview",
      "Filled Status",
      "Fill Status by Product",
      "Deliveries",
    ])
      await expect(main(p).getByText(label, { exact: true })).toBeVisible();
    await expect(combo(p, 0)).toContainText("All Branches");
    for (const i of [1, 2])
      await expect(combo(p, i)).toContainText("Last 7 Days");
  }));
/**
 * Test ID: DASH-02
 * Role: Admin
 * Module: Dashboard
 * Objective: Verify DASH-02 - Order summary API mapping using the explicit actions and assertions in this test.
 * Steps: Follow the DASH-02 - Order summary API mapping flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - DASH-02 - Order summary API mapping", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    expect(new Set(d.statuses.map((x) => x.status)).size).toBe(
      d.statuses.length,
    );
    await orderMapping(p, d);
  }));
/**
 * Test ID: DASH-03
 * Role: Admin
 * Module: Dashboard
 * Objective: Verify DASH-03 - Delivery trend arithmetic and labels using the explicit actions and assertions in this test.
 * Steps: Follow the DASH-03 - Delivery trend arithmetic and labels flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - DASH-03 - Delivery trend arithmetic and labels", async ({
  page: p,
}) =>
  safe(p, async () => {
    const d = await open(p);
    expect(d.deliveriesTrend.map((x) => x.range).sort()).toEqual(
      [...ranges].sort(),
    );
    for (const t of d.deliveriesTrend) {
      expect(t.buckets.reduce((n, b) => n + b.count, 0)).toBe(t.total);
      expect(
        t.buckets.every((b) => Number.isInteger(b.count) && b.count >= 0),
      ).toBe(true);
    }
    await deliveryLabels(p, d, "7d");
  }));
/**
 * Test ID: DASH-04
 * Role: Admin
 * Module: Dashboard
 * Objective: Verify DASH-04 - Delivery range switching using the explicit actions and assertions in this test.
 * Steps: Follow the DASH-04 - Delivery range switching flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - DASH-04 - Delivery range switching", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    for (const [label, r] of [
      ["Last 30 Days", "30d"],
      ["Last 90 Days", "90d"],
      ["Last 7 Days", "7d"],
    ]) {
      await choose(p, 2, label);
      await deliveryLabels(p, d, r);
      await expect(combo(p, 1)).toContainText("Last 7 Days");
    }
  }));
/**
 * Test ID: DASH-05
 * Role: Admin
 * Module: Dashboard
 * Objective: Verify DASH-05 - Asset trend arithmetic and legend using the explicit actions and assertions in this test.
 * Steps: Follow the DASH-05 - Asset trend arithmetic and legend flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - DASH-05 - Asset trend arithmetic and legend", async ({
  page: p,
}) =>
  safe(p, async () => {
    const d = await open(p);
    expect(d.assetTrends.map((x) => x.range).sort()).toEqual(
      [...ranges].sort(),
    );
    for (const t of d.assetTrends) {
      expect(t.statuses.reduce((n, s) => n + s.count, 0)).toBe(t.total);
      expect(
        t.statuses.every((s) => Number.isInteger(s.count) && s.count >= 0),
      ).toBe(true);
    }
    for (const label of [
      "In House",
      "In Transit",
      "Loaded",
      "Refilling",
      "With Customer",
    ])
      await expect(
        main(p).getByRole("img", { name: `${label} legend icon`, exact: true }),
      ).toBeVisible();
    await expect(chart(p, 0)).toBeVisible();
  }));
/**
 * Test ID: DASH-06
 * Role: Admin
 * Module: Dashboard
 * Objective: Verify DASH-06 - Asset range switching using the explicit actions and assertions in this test.
 * Steps: Follow the DASH-06 - Asset range switching flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - DASH-06 - Asset range switching", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    for (const [label, r] of [
      ["Last 30 Days", "30d"],
      ["Last 90 Days", "90d"],
      ["Last 7 Days", "7d"],
    ]) {
      await choose(p, 1, label);
      const t = d.assetTrends.find((x) => x.range === r)!;
      expect(t).toBeDefined();
      await expect(chart(p, 0)).toBeVisible();
      await expect(combo(p, 2)).toContainText("Last 7 Days");
      console.log("ASSET RANGE:", r, "API TOTAL:", t.total);
    }
  }));
/**
 * Test ID: DASH-07
 * Role: Admin
 * Module: Dashboard
 * Objective: Verify DASH-07 - Cylinder fill and product breakdown using the explicit actions and assertions in this test.
 * Steps: Follow the DASH-07 - Cylinder fill and product breakdown flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - DASH-07 - Cylinder fill and product breakdown", async ({
  page: p,
}) =>
  safe(p, async () => {
    const d = await open(p);
    expect(d.fillStatusByProduct.reduce((n, x) => n + x.full, 0)).toBe(
      d.fillStatus.full,
    );
    expect(d.fillStatusByProduct.reduce((n, x) => n + x.empty, 0)).toBe(
      d.fillStatus.empty,
    );
    await fillMapping(p, d);
  }));
/**
 * Test ID: DASH-08
 * Role: Admin
 * Module: Dashboard
 * Objective: Verify DASH-08 - Branch filtering and restoration using the explicit actions and assertions in this test.
 * Steps: Follow the DASH-08 - Branch filtering and restoration flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - DASH-08 - Branch filtering and restoration", async ({
  page: p,
}) =>
  safe(p, async () => {
    const d = await open(p);
    expect(d.warehouseIds).toContain(6);
    const filtered = await capture(
      p,
      () => choose(p, 0, "Midland"),
      (u) => u.searchParams.get("warehouseIds") === "6",
    );
    expect(filtered.warehouseIds).toEqual([6]);
    await orderMapping(p, filtered);
    await fillMapping(p, filtered);
    await choose(p, 0, "All Branches");
    await orderMapping(p, d);
    await fillMapping(p, d);
  }));
