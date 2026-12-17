import { test, expect, type Page, type Locator } from "@playwright/test";
import { openAssetList } from "../../helpers/asset-list-filter.helper";
import { protectAssetEditRequests } from "../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(120000);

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
  loadedAssetCount: number;
  assignedOrderCount: number;
  currentManifest: { driver: { name: string } | null } | null;
  readyForDispatch: boolean;
  label: string | null;
  maxCylinderCapacity: number | null;
  maxPayloadKg: string | null;
  registrationExpiry: string | null;
  insuranceExpiry: string | null;
  lastInspectionDate: string | null;
  nextInspectionDate: string | null;
  isActive: boolean;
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
async function safe(
  p: Page,
  action: (
    writes: Awaited<ReturnType<typeof protectAssetEditRequests>>,
  ) => Promise<void>,
  expected = 0,
) {
  const writes = await protectAssetEditRequests(p);
  try {
    await action(writes);
  } catch (e) {
    console.log(
      "FAILURE SCREEN:",
      await p
        .locator("body")
        .ariaSnapshot({ timeout: 3000 })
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
    expect.soft(unexpected).toHaveLength(expected);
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

const statusLabel = (s: string) =>
  s === "ON_TRIP" ? "In Transit" : s.charAt(0) + s.slice(1).toLowerCase();
function choose(f: Fleet, predicate: (t: Truck) => boolean): Truck {
  const t = f.trucks.find(predicate);
  expect(t, "Required truck fixture exists").toBeDefined();
  return t!;
}
async function detail(p: Page, t: Truck): Promise<Truck> {
  // Search first so the selected truck is reachable even beyond page one.
  await search(p).fill(t.truckNumber);
  const cell = table(p).getByRole("cell", { name: t.truckNumber, exact: true });
  await expect(cell).toBeVisible();
  const pending = p.waitForResponse(
    (r) =>
      r.request().method() === "GET" &&
      new URL(r.url()).origin === new URL(p.url()).origin &&
      new URL(r.url()).pathname === `/api/proxy/trucks/${t.id}`,
    { timeout: 20000 },
  );
  await cell.click();
  const r = await pending;
  expect(r.status()).toBe(200);
  const b = await r.json();
  expect(b.success).toBe(true);
  const d = b.data as Truck;
  expect(d.id).toBe(t.id);
  expect(d.truckNumber).toBe(t.truckNumber);
  await expect(
    main(p).getByRole("heading", { name: t.truckNumber, exact: true }),
  ).toBeVisible();
  await expect(
    main(p).getByRole("heading", { name: /Orders on this truck/ }),
  ).toBeVisible();
  expect(new URL(p.url()).searchParams.get("truckId")).toBe(String(t.id));
  return d;
}
async function info(p: Page) {
  await main(p).getByRole("button", { name: "Truck", exact: true }).click();
  const d = p.getByRole("dialog", { name: "Truck", exact: true });
  await expect(d).toBeVisible();
  await expect(
    d.getByRole("heading", { name: "Vehicle", exact: true }),
  ).toBeVisible();
  await expect(
    d.getByRole("heading", { name: "Records", exact: true }),
  ).toBeVisible();
  console.log("TRUCK INFORMATION:", await d.ariaSnapshot());
  return d;
}
const normalize = (v: string) => v.replace(/\s+/g, " ").trim();
async function field(d: Locator, label: string, value: string | number) {
  const escaped = String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const key = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  await expect
    .poll(async () => normalize(await d.innerText()), {
      message: `Truck field ${label}`,
    })
    .toMatch(new RegExp(`${key}\\s+${escaped}(?:\\s|$)`));
}
async function add(p: Page) {
  await main(p).getByRole("button", { name: "Add Truck", exact: true }).click();
  const d = p.getByRole("dialog", { name: "Add New Truck", exact: true });
  await expect(d).toBeVisible();
  await expect(d.getByRole("combobox")).toBeEnabled({ timeout: 15000 });
  return d;
}
async function branch(p: Page, d: Locator, name: string) {
  await d.getByRole("combobox").click();
  const option = p.getByRole("option", { name, exact: true });
  await expect(option).toBeVisible();
  await option.click();
  await expect(d.getByRole("combobox")).toContainText(name);
}
const create = (d: Locator) =>
  d.getByRole("button", { name: "Create Truck", exact: true });
const cancel = async (d: Locator) => {
  await d.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(d).toBeHidden();
};
const populated = (t: Truck) =>
  Boolean(
    t.make &&
    t.model &&
    t.year &&
    t.vin &&
    t.plateNumber &&
    t.maxCylinderCapacity &&
    t.maxPayloadKg,
  );

/**
 * Test ID: TRK-09
 * Role: Admin
 * Module: Trucks
 * Objective: Verify TRK-09 - Truck Details navigation and empty state using the explicit actions and assertions in this test.
 * Steps: Follow the TRK-09 - Truck Details navigation and empty state flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - TRK-09 - Truck Details navigation and empty state", async ({
  page: p,
}) =>
  safe(p, async () => {
    const f = await open(p);
    const t = choose(
      f,
      (t) =>
        t.status === "AVAILABLE" &&
        !t.assignedOrderCount &&
        !t.loadedAssetCount,
    );
    await detail(p, t);
    await expect(
      main(p).getByText("No orders on this truck yet.", { exact: true }),
    ).toBeVisible();
    await expect(
      main(p).getByText(/Nothing is loaded on this truck yet/),
    ).toBeVisible();
    await expect(
      main(p).getByRole("button", { name: "Generate Manifest", exact: true }),
    ).toBeDisabled();
    await main(p).getByRole("button", { name: "Back", exact: true }).click();
    await expect(search(p)).toBeVisible();
    await expect(table(p)).toBeVisible();
  }));
/**
 * Test ID: TRK-10
 * Role: Admin
 * Module: Trucks
 * Objective: Verify TRK-10 - Vehicle identity and registration information using the explicit actions and assertions in this test.
 * Steps: Follow the TRK-10 - Vehicle identity and registration information flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - TRK-10 - Vehicle identity and registration information", async ({
  page: p,
}) =>
  safe(p, async () => {
    const f = await open(p);
    const t = await detail(p, choose(f, populated));
    const d = await info(p);
    await expect(d.getByText(t.truckNumber, { exact: true })).toBeVisible();
    await field(d, "Label", t.label ?? "—");
    await field(d, "Plate", t.plateNumber!);
    await field(d, "VIN", t.vin!);
    await expect(d).toContainText(t.make!);
    await expect(d).toContainText(t.model!);
    await expect(d).toContainText(String(t.year));
    await expect(
      d.getByRole("button", { name: "Edit", exact: true }),
    ).toBeEnabled();
  }));
/**
 * Test ID: TRK-11
 * Role: Admin
 * Module: Trucks
 * Objective: Verify TRK-11 - Driver and branch information using the explicit actions and assertions in this test.
 * Steps: Follow the TRK-11 - Driver and branch information flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - TRK-11 - Driver and branch information", async ({ page: p }) =>
  safe(p, async () => {
    const f = await open(p);
    const t = await detail(
      p,
      choose(f, (t) => !!t.currentManifest?.driver?.name),
    );
    await expect(
      main(p).getByText(
        new RegExp(
          "Driver\\s+" +
            t.currentManifest!.driver!.name.replace(
              /[.*+?^${}()|[\]\\]/g,
              "\\$&",
            ),
        ),
      ),
    ).toBeVisible();
    const d = await info(p);
    await field(d, "Branch", t.warehouse!.name);
    await field(d, "Status", statusLabel(t.status));
  }));
/**
 * Test ID: TRK-12
 * Role: Admin
 * Module: Trucks
 * Objective: Verify TRK-12 - Cylinder capacity and maximum payload using the explicit actions and assertions in this test.
 * Steps: Follow the TRK-12 - Cylinder capacity and maximum payload flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The captured request payload matches the asserted contract; the intercepted request is not a persistent application change.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - TRK-12 - Cylinder capacity and maximum payload", async ({
  page: p,
}) =>
  safe(p, async () => {
    const f = await open(p);
    const t = await detail(p, choose(f, populated));
    const d = await info(p);
    await field(d, "Capacity", t.maxCylinderCapacity!);
    await field(d, "Payload (kg)", Number(t.maxPayloadKg));
    for (const label of [
      "Registration",
      "Insurance",
      "Last inspection",
      "Next inspection",
    ])
      await expect(d).toContainText(label);
  }));
/**
 * Test ID: TRK-13
 * Role: Admin
 * Module: Trucks
 * Objective: Verify TRK-13 - Add Truck defaults and branch options using the explicit actions and assertions in this test.
 * Steps: Follow the TRK-13 - Add Truck defaults and branch options flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - TRK-13 - Add Truck defaults and branch options", async ({
  page: p,
}) =>
  safe(p, async () => {
    const f = await open(p);
    const d = await add(p);
    for (const name of [
      "Truck Number",
      "Label",
      "Make",
      "Model",
      "Year Of Registration",
      "Plate Number",
      "VIN",
    ])
      await expect(
        d.getByRole("textbox", { name: new RegExp("^" + name) }),
      ).toBeVisible();
    await expect(d.locator("input[readonly]")).toHaveValue("Available");
    await expect(d.locator("#year")).toHaveAttribute("maxlength", "4");
    for (const id of ["maxCylinderCapacity", "maxPayloadKg"])
      await expect(d.locator("#" + id)).toHaveAttribute("min", "1");
    await expect(d.getByPlaceholder("MM/DD/YYYY")).toHaveCount(4);
    await d.getByRole("combobox").click();
    await expect(p.getByRole("option").first()).toBeVisible();
    const names = (await p.getByRole("option").allTextContents()).map((x) =>
      x.trim(),
    );
    console.log("BRANCH OPTIONS:", names);
    for (const name of new Set(
      f.trucks.map((t) => t.warehouse?.name).filter(Boolean),
    ))
      expect(names).toContain(name);
    await p.keyboard.press("Escape");
    await cancel(d);
  }));
/**
 * Test ID: TRK-14
 * Role: Admin
 * Module: Trucks
 * Objective: Verify TRK-14 - Mandatory fields and invalid capacities using the explicit actions and assertions in this test.
 * Steps: Follow the TRK-14 - Mandatory fields and invalid capacities flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - TRK-14 - Mandatory fields and invalid capacities", async ({
  page: p,
}) =>
  safe(p, async (writes) => {
    const f = await open(p);
    const d = await add(p);
    // Each attempted submission must remain local; any outgoing write is blocked.
    async function reject(label: string) {
      const before = writes.length;
      if (await create(d).isEnabled()) await create(d).click();
      await p.waitForTimeout(750);
      expect(writes.length, label).toBe(before);
      await expect(d).toBeVisible();
      console.log(label, await d.ariaSnapshot());
    }
    await reject("Missing number and branch");
    await d.locator("#truckNumber").fill("AUTO-" + Date.now());
    await reject("Missing branch");
    await branch(p, d, choose(f, (t) => !!t.warehouse).warehouse!.name);
    await d.locator("#truckNumber").fill("   ");
    await reject("Whitespace truck number");
    await d.locator("#truckNumber").fill("AUTO-" + Date.now());
    for (const id of ["maxCylinderCapacity", "maxPayloadKg"]) {
      const input = d.locator("#" + id);
      await input.fill("-1");
      const state = await input.evaluate((e) => {
        const i = e as HTMLInputElement;
        return {
          value: i.value,
          min: i.min,
          rangeUnderflow: i.validity.rangeUnderflow,
        };
      });
      console.log("NEGATIVE INPUT:", id, JSON.stringify(state));
      if (state.value === "" || Number(state.value) >= 1) {
        console.log("Negative input cleared or normalized:", id);
        expect(writes).toHaveLength(0);
      } else {
        await reject("Negative " + id);
      }
      await input.fill("");
    }
    await cancel(d);
  }));
/**
 * Test ID: TRK-15
 * Role: Admin
 * Module: Trucks
 * Objective: Verify TRK-15 - Truck creation request payload (blocked) using the explicit actions and assertions in this test.
 * Steps: Follow the TRK-15 - Truck creation request payload (blocked) flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The captured request payload matches the asserted contract; the intercepted request is not a persistent application change.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - TRK-15 - Truck creation request payload (blocked)", async ({
  page: p,
}) =>
  safe(
    p,
    async (writes) => {
      const f = await open(p);
      const t = choose(f, (t) => !!t.warehouse);
      const d = await add(p);
      const number = "AUTO-TRK-" + Date.now();
      for (const [id, value] of Object.entries({
        truckNumber: number,
        label: "Automation truck",
        make: "Ford",
        model: "F-550",
        year: "2025",
        plateNumber: "AUTO-" + Date.now(),
        vin: "1FDUF5GT8LDA12345",
        maxCylinderCapacity: "60",
        maxPayloadKg: "5500",
      }))
        await d.locator("#" + id).fill(value);
      // VIN is optional; avoid reusing an existing VIN from the fleet.
      await d.locator("#vin").fill("");
      await branch(p, d, t.warehouse!.name);
      await create(d).click();
      await expect
        .poll(
          () =>
            writes.filter(
              (w) =>
                w.method === "POST" &&
                w.origin === new URL(p.url()).origin &&
                w.endpoint === "/api/proxy/trucks",
            ).length,
          { timeout: 10000 },
        )
        .toBe(1);
      const w = writes.find(
        (w) => w.method === "POST" && w.endpoint === "/api/proxy/trucks",
      )!;
      console.log("BLOCKED CREATE TRUCK PAYLOAD:", JSON.stringify(w.payload));
      expect(w.payload).toMatchObject({
        truckNumber: number,
        label: "Automation truck",
        make: "Ford",
        model: "F-550",
      });
      const payload = w.payload as Record<string, unknown>;
      expect(Number(payload.warehouseId)).toBe(t.warehouseId);
      expect(Number(payload.year)).toBe(2025);
      expect(Number(payload.maxCylinderCapacity)).toBe(60);
      expect(Number(payload.maxPayloadKg)).toBe(5500);
    },
    1,
  ));
/**
 * Test ID: TRK-16
 * Role: Admin
 * Module: Trucks
 * Objective: Verify TRK-16 - Status action eligibility and edit availability using the explicit actions and assertions in this test.
 * Steps: Follow the TRK-16 - Status action eligibility and edit availability flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - TRK-16 - Status action eligibility and edit availability", async ({
  page: p,
}) =>
  safe(p, async () => {
    const f = await open(p);
    for (const t of f.trucks.slice(0, 20)) {
      const r = table(p)
        .getByRole("row")
        .filter({
          has: p.getByRole("cell", { name: t.truckNumber, exact: true }),
        });
      await expect(r).toHaveCount(1);
      if (t.status === "ON_TRIP")
        await expect(
          r.getByRole("button", { name: "Mark as Available", exact: true }),
        ).toBeEnabled();
      else if (t.status === "AVAILABLE" && t.readyForDispatch)
        await expect(
          r.getByRole("button", { name: "Mark In Transit", exact: true }),
        ).toBeEnabled();
      else {
        await expect(
          r.getByRole("button", { name: "Mark In Transit", exact: true }),
        ).toHaveCount(0);
        await expect(
          r.getByRole("button", { name: "Mark as Available", exact: true }),
        ).toHaveCount(0);
      }
    }
    await detail(p, choose(f, populated));
    const d = await info(p);
    await d.getByRole("button", { name: "Edit", exact: true }).click();
    const dialog = p.getByRole("dialog", { name: "Edit Truck", exact: true });
    await expect(dialog).toBeVisible();
    console.log("EDIT TRUCK SCREEN:", await dialog.ariaSnapshot());
    await expect(
      dialog.getByRole("button", { name: "Cancel", exact: true }),
    ).toBeVisible();
    await cancel(dialog);
    const view = p.getByRole("dialog", { name: "Truck", exact: true });
    if (await view.isVisible()) {
      await view.getByRole("button", { name: "Close", exact: true }).click();
      await expect(view).toBeHidden();
    }
    await expect(
      main(p).getByRole("button", { name: "Truck", exact: true }),
    ).toBeVisible();
  }));
