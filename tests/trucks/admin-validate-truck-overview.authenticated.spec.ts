import { test, expect, type Page } from "@playwright/test";
import { openAssetList } from "../../helpers/asset-list-filter.helper";
import { protectAssetEditRequests } from "../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(90000);

type Truck = {
  id: number;
  truckNumber: string;
  plateNumber: string | null;
  vin: string | null;
  make: string | null;
  model: string | null;
  year: number | null;
  status: string;
  warehouseId: number;
  warehouse: { id: number; name: string } | null;
  assignedOrderCount: number;
  currentManifest: { driver: { name: string } | null } | null;
  readyForDispatch: boolean;
};
type Fleet = {
  trucks: Truck[];
  pagination: {
    total: number;
    limit: number;
    page: number;
    totalPages: number;
  };
  displayCounts: {
    total: number;
    availableCount: number;
    maintenanceCount: number;
    inactiveCount: number;
  };
};
const main = (p: Page) => p.getByRole("main");
const table = (p: Page) => main(p).getByRole("table").filter({ visible: true });
const rows = (p: Page) =>
  table(p)
    .locator("tbody tr")
    .filter({ has: p.locator("td:nth-child(8)") });
const search = (p: Page) => main(p).getByRole("searchbox");
const size = (p: Page) => main(p).getByRole("combobox");
const status = (s: string) =>
  s === "ON_TRIP"
    ? "In Transit"
    : s
        .toLowerCase()
        .split("_")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ");
const norm = (s: string) => s.trim().replace(/\s+/g, " ");
async function safe(p: Page, action: () => Promise<void>) {
  const writes = await protectAssetEditRequests(p);
  try {
    await action();
  } catch (e) {
    console.log(
      "FAILURE SCREEN:",
      await main(p)
        .ariaSnapshot()
        .catch(() => ""),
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
async function open(p: Page): Promise<Fleet> {
  await openAssetList(p);
  const pending = p.waitForResponse(
    (r) =>
      r.request().method() === "GET" &&
      new URL(r.url()).origin === new URL(p.url()).origin &&
      new URL(r.url()).pathname === "/api/proxy/trucks",
    { timeout: 25000 },
  );
  const sidebar = p.getByRole("complementary");
  await sidebar.getByRole("button", { name: "Trucks", exact: true }).click();
  const overview = sidebar.getByRole("button", {
    name: "Truck Overview",
    exact: true,
  });
  await expect(overview).toBeVisible();
  if (new URL(p.url()).searchParams.get("view") !== "Truck Overview")
    await overview.click();
  const response = await pending;
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.success).toBe(true);
  const data = body.data as Fleet;
  expect(data.trucks.length).toBeGreaterThan(0);
  expect(data.trucks.length).toBe(data.pagination.total);
  console.log(
    "FLEET API:",
    response.url(),
    JSON.stringify(data.pagination),
    JSON.stringify(data.displayCounts),
  );
  await expect(search(p)).toBeVisible();
  await expect(table(p)).toBeVisible();
  await expect(rows(p)).toHaveCount(Math.min(20, data.trucks.length));
  return data;
}
async function cells(p: Page) {
  return rows(p).evaluateAll((rs) =>
    rs.map((r) =>
      Array.from(r.querySelectorAll("td"))
        .slice(0, 7)
        .map((c) => (c.textContent ?? "").trim().replace(/\s+/g, " ")),
    ),
  );
}
function expected(t: Truck) {
  return [
    t.truckNumber,
    t.warehouse?.name ?? "—",
    norm(`${t.make ?? ""} ${t.model ?? ""} · ${t.year ?? ""}`),
    t.plateNumber ?? "",
    t.currentManifest?.driver?.name ?? "—",
    String(t.assignedOrderCount),
    status(t.status),
  ];
}
async function validate(p: Page, trucks: Truck[]) {
  await expect(rows(p)).toHaveCount(trucks.length);
  await expect
    .poll(async () => (await cells(p)).map((r) => JSON.stringify(r)).sort())
    .toEqual(trucks.map((t) => JSON.stringify(expected(t))).sort());
}
async function fleetCount(p: Page, count: number) {
  await expect
    .poll(async () => {
      const snap = await main(p).ariaSnapshot();
      return Number(snap.match(/Fleet\s+(\d+)\s+trucks?/i)?.[1] ?? -1);
    })
    .toBe(count);
}
async function range(p: Page, first: number, last: number, total: number) {
  const re = new RegExp(`\\b${first}\\s*[–—-]\\s*${last}\\s+of\\s+${total}\\b`);
  await expect
    .poll(async () => re.test(await main(p).ariaSnapshot()))
    .toBe(true);
}
async function find(p: Page, query: string, matches: Truck[]) {
  await search(p).fill(query);
  await validate(p, matches.slice(0, 20));
  await fleetCount(p, matches.length);
  console.log("SEARCH:", query, "MATCHES:", matches.length);
}
function matching(data: Fleet, q: string) {
  return data.trucks.filter((t) =>
    [t.truckNumber, t.plateNumber, t.vin, t.warehouse?.name].some((v) =>
      v?.toLowerCase().includes(q.toLowerCase()),
    ),
  );
}
async function changeSize(p: Page, n: number) {
  await size(p).click();
  const option = p.getByRole("option", { name: String(n), exact: true });
  await expect(option).toBeVisible();
  await option.click();
  await expect(size(p)).toContainText(String(n));
}

/**
 * Test ID: TRK-01
 * Role: Admin
 * Module: Trucks
 * Objective: Verify TRK-01 - Truck Overview navigation and controls using the explicit actions and assertions in this test.
 * Steps: Follow the TRK-01 - Truck Overview navigation and controls flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - TRK-01 - Truck Overview navigation and controls", async ({
  page: p,
}) =>
  safe(p, async () => {
    await open(p);
    expect(new URL(p.url()).searchParams.get("view")).toBe("Truck Overview");
    expect(new URL(p.url()).searchParams.get("section")).toBe("Trucks");
    await expect(
      main(p).getByRole("button", { name: "Add Truck", exact: true }),
    ).toBeEnabled();
    await expect(search(p)).toHaveAttribute(
      "placeholder",
      /Search truck number, plate, VIN, branch/,
    );
    await expect(size(p)).toContainText("20");
  }));
/**
 * Test ID: TRK-02
 * Role: Admin
 * Module: Trucks
 * Objective: Verify TRK-02 - Fleet table headers and API/UI consistency using the explicit actions and assertions in this test.
 * Steps: Follow the TRK-02 - Fleet table headers and API/UI consistency flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - TRK-02 - Fleet table headers and API/UI consistency", async ({
  page: p,
}) =>
  safe(p, async () => {
    const d = await open(p);
    await expect(table(p).getByRole("columnheader")).toHaveText([
      "Truck Number",
      "Branch",
      "Make / Model / Year",
      "Plate Number",
      "Driver",
      "Orders Assigned",
      "Status",
      "Actions",
    ]);
    expect(new Set(d.trucks.map((t) => t.id)).size).toBe(d.trucks.length);
    await validate(p, d.trucks.slice(0, 20));
  }));
/**
 * Test ID: TRK-03
 * Role: Admin
 * Module: Trucks
 * Objective: Verify TRK-03 - Fleet summary and status counts using the explicit actions and assertions in this test.
 * Steps: Follow the TRK-03 - Fleet summary and status counts flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - TRK-03 - Fleet summary and status counts", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    const c = d.displayCounts;
    const transit = d.trucks.filter((t) => t.status === "ON_TRIP").length;
    expect(c.total).toBe(d.trucks.length);
    expect(c.availableCount).toBe(
      d.trucks.filter((t) => t.status === "AVAILABLE").length,
    );
    expect(c.total).toBe(
      c.availableCount + transit + c.maintenanceCount + c.inactiveCount,
    );
    for (const [label, n] of [
      ["Total Trucks", c.total],
      ["Available", c.availableCount],
      ["In Transit", transit],
      ["Maintenance", c.maintenanceCount],
      ["Inactive", c.inactiveCount],
    ] as const) {
      await expect
        .poll(
          async () => {
            const snapshot = await main(p).ariaSnapshot();
            const lines = snapshot.split("\n").map((line) => line.trim());
            const index = lines.indexOf(`- paragraph: ${label}`);
            if (index < 0) return null;
            const match = lines[index + 1]?.match(/^- paragraph: "?(\d+)"?$/);
            return match ? Number(match[1]) : null;
          },
          { message: `Fleet summary: ${label}` },
        )
        .toBe(n);
      console.log("FLEET SUMMARY:", label, n);
    }
    await fleetCount(p, c.total);
  }));
/**
 * Test ID: TRK-04
 * Role: Admin
 * Module: Trucks
 * Objective: Verify TRK-04 - Truck number search using the explicit actions and assertions in this test.
 * Steps: Follow the TRK-04 - Truck number search flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - TRK-04 - Truck number search", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    const q = d.trucks[0].truckNumber;
    await find(p, q, matching(d, q));
  }));
/**
 * Test ID: TRK-05
 * Role: Admin
 * Module: Trucks
 * Objective: Verify TRK-05 - Plate and VIN search using the explicit actions and assertions in this test.
 * Steps: Follow the TRK-05 - Plate and VIN search flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - TRK-05 - Plate and VIN search", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    const t = d.trucks.find((t) => t.plateNumber && t.vin);
    expect(t, "Truck with plate and VIN required").toBeDefined();
    for (const q of [t!.plateNumber!, t!.vin!])
      await find(p, q, matching(d, q));
  }));
/**
 * Test ID: TRK-06
 * Role: Admin
 * Module: Trucks
 * Objective: Verify TRK-06 - Branch search using the explicit actions and assertions in this test.
 * Steps: Follow the TRK-06 - Branch search flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - TRK-06 - Branch search", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    const q = d.trucks.find((t) => t.warehouse?.name)?.warehouse?.name;
    expect(q).toBeTruthy();
    await find(p, q!, matching(d, q!));
  }));
/**
 * Test ID: TRK-07
 * Role: Admin
 * Module: Trucks
 * Objective: Verify TRK-07 - Invalid search and reset using the explicit actions and assertions in this test.
 * Steps: Follow the TRK-07 - Invalid search and reset flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - TRK-07 - Invalid search and reset", async ({ page: p }) =>
  safe(p, async () => {
    const d = await open(p);
    const q = `NO-TRUCK-${Date.now()}`;
    await find(p, q, []);
    await find(p, "", d.trucks);
  }));
/**
 * Test ID: TRK-08
 * Role: Admin
 * Module: Trucks
 * Objective: Verify TRK-08 - Page sizes and multi-page navigation using the explicit actions and assertions in this test.
 * Steps: Follow the TRK-08 - Page sizes and multi-page navigation flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - TRK-08 - Page sizes and multi-page navigation", async ({
  page: p,
}) =>
  safe(p, async () => {
    const d = await open(p);
    const total = d.trucks.length;
    expect(
      total,
      "At least 11 trucks required for multi-page test",
    ).toBeGreaterThan(10);
    await size(p).click();
    await expect(
      p.getByRole("option", { name: "10", exact: true }),
    ).toBeVisible();
    await expect(p.getByRole("option")).toHaveText(["10", "20", "50", "100"]);
    await p.keyboard.press("Escape");
    await changeSize(p, 10);
    await validate(p, d.trucks.slice(0, 10));
    await range(p, 1, 10, total);
    await main(p).getByRole("button", { name: "2", exact: true }).click();
    await validate(p, d.trucks.slice(10, 20));
    await range(p, 11, Math.min(20, total), total);
    await main(p).getByRole("button", { name: "1", exact: true }).click();
    await validate(p, d.trucks.slice(0, 10));
    for (const n of [50, 100, 20]) {
      await changeSize(p, n);
      await validate(p, d.trucks.slice(0, n));
      await range(p, 1, Math.min(n, total), total);
    }
  }));
