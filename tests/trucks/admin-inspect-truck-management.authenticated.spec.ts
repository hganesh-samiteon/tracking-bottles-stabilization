import { test, expect, type Page, type Response } from "@playwright/test";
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

async function snapshot(p: Page, label: string) {
  console.log(`\n========== ${label} ==========`);
  console.log("URL:", p.url());
  console.log(await p.locator("body").ariaSnapshot());
  console.log(
    "VISIBLE CONTROLS:",
    JSON.stringify(
      await p
        .locator("button,input,select,textarea,a")
        .filter({ visible: true })
        .evaluateAll((es) =>
          es.map((e) => ({
            tag: e.tagName,
            text: e.textContent?.trim(),
            type: e.getAttribute("type"),
            id: e.id,
            placeholder: e.getAttribute("placeholder"),
            min: e.getAttribute("min"),
            max: e.getAttribute("max"),
            maxLength: e.getAttribute("maxlength"),
            required: e.hasAttribute("required"),
            readOnly: e.hasAttribute("readonly"),
            disabled:
              e.hasAttribute("disabled") ||
              e.getAttribute("aria-disabled") === "true",
            title: e.getAttribute("title"),
            href: e.getAttribute("href"),
            icons: Array.from(e.querySelectorAll("svg")).map((s) =>
              s.getAttribute("class"),
            ),
          })),
        ),
      null,
      2,
    ),
  );
}
async function inspect(p: Page, action: () => Promise<void>) {
  await safe(p, async () => {
    const pending: Promise<void>[] = [];
    const listener = (r: Response) => {
      const u = new URL(r.url());
      if (
        r.request().method() !== "GET" ||
        !/^\/api\/proxy\/(trucks|truck-loads|orders|drivers|warehouses)(\/|$)/.test(
          u.pathname,
        )
      )
        return;
      pending.push(
        (async () => {
          console.log(
            "API:",
            r.status(),
            u.pathname + u.search,
            JSON.stringify(await r.json().catch(() => null)),
          );
        })(),
      );
    };
    p.on("response", listener);
    try {
      await action();
    } finally {
      p.off("response", listener);
      await Promise.allSettled(pending);
    }
  });
}
async function detail(p: Page, t: Truck) {
  const response = p.waitForResponse(
    (r) =>
      r.request().method() === "GET" &&
      new URL(r.url()).pathname === `/api/proxy/trucks/${t.id}`,
    { timeout: 20000 },
  );
  await table(p)
    .getByRole("cell", { name: t.truckNumber, exact: true })
    .click();
  expect((await response).status()).toBe(200);
  await expect(
    main(p).getByRole("heading", { name: t.truckNumber, exact: true }),
  ).toBeVisible();
  await expect(
    main(p).getByRole("heading", { name: /Orders on this truck/ }),
  ).toBeVisible();
  await p.waitForTimeout(1500); // diagnostic observation only
  await snapshot(p, `DETAIL ${t.truckNumber}`);
}
async function closeDialog(p: Page) {
  const d = p.getByRole("dialog").filter({ visible: true });
  if ((await d.count()) === 1) {
    const b = d.getByRole("button", { name: "Cancel", exact: true });
    if ((await b.count()) === 1) await b.click();
    else {
      const c = d.getByRole("button", { name: "Close", exact: true });
      if ((await c.count()) === 1) await c.click();
      else await p.keyboard.press("Escape");
    }
    await expect(d).toBeHidden();
  }
}
/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Trucks
 * Objective: Verify Inspect truck creation and branch options using the explicit actions and assertions in this test.
 * Steps: Follow the Inspect truck creation and branch options flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - Inspect truck creation and branch options", async ({ page: p }) =>
  inspect(p, async () => {
    await open(p);
    await main(p)
      .getByRole("button", { name: "Add Truck", exact: true })
      .click();
    const d = p.getByRole("dialog", { name: "Add New Truck", exact: true });
    await expect(d).toBeVisible();
    const combo = d.getByRole("combobox");
    await expect(combo).toBeEnabled({ timeout: 15000 });
    await snapshot(p, "ADD TRUCK READY");
    await combo.click();
    await expect(p.getByRole("option").first()).toBeVisible();
    console.log(
      "BRANCH OPTIONS:",
      await p.getByRole("option").allTextContents(),
    );
    await p.keyboard.press("Escape");
    await closeDialog(p);
  }));
/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Trucks
 * Objective: Verify Inspect empty truck information and order assignment using the explicit actions and assertions in this test.
 * Steps: Follow the Inspect empty truck information and order assignment flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - Inspect empty truck information and order assignment", async ({
  page: p,
}) =>
  inspect(p, async () => {
    const f = await open(p);
    const t = f.trucks.find(
      (t) =>
        t.assignedOrderCount === 0 &&
        t.loadedAssetCount === 0 &&
        t.status === "AVAILABLE",
    );
    expect(t).toBeDefined();
    await detail(p, t!);
    await main(p).getByRole("button", { name: "Truck", exact: true }).click();
    await p.waitForTimeout(1000);
    await snapshot(p, "TRUCK INFORMATION");
    if ((await p.getByRole("dialog").filter({ visible: true }).count()) === 1)
      await closeDialog(p);
    else if (
      !(await main(p)
        .getByRole("button", { name: "Assign Orders", exact: true })
        .first()
        .isVisible())
    ) {
      console.log(
        "Truck information changed view; assignment inspection deferred to separate test",
      );
      return;
    }
    await main(p)
      .getByRole("button", { name: "Assign Orders", exact: true })
      .first()
      .click();
    await p.waitForTimeout(1500);
    await snapshot(p, "ASSIGN ORDERS EMPTY TRUCK");
  }));
/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Trucks
 * Objective: Verify Inspect available loaded truck and manifest using the explicit actions and assertions in this test.
 * Steps: Follow the Inspect available loaded truck and manifest flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - Inspect available loaded truck and manifest", async ({
  page: p,
}) =>
  inspect(p, async () => {
    const f = await open(p);
    const t = f.trucks.find(
      (t) =>
        t.status === "AVAILABLE" && t.loadedAssetCount > 0 && t.currentManifest,
    );
    expect(t).toBeDefined();
    await detail(p, t!);
  }));
/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Trucks
 * Objective: Verify Inspect assigned in-transit truck operations using the explicit actions and assertions in this test.
 * Steps: Follow the Inspect assigned in-transit truck operations flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - Inspect assigned in-transit truck operations", async ({
  page: p,
}) =>
  inspect(p, async () => {
    const f = await open(p);
    const t = f.trucks.find(
      (t) =>
        t.status === "ON_TRIP" &&
        t.assignedOrderCount > 0 &&
        t.loadedAssetCount > 0,
    );
    expect(t).toBeDefined();
    await detail(p, t!);
  }));
/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Trucks
 * Objective: Verify Inspect assigned available truck and eligible orders using the explicit actions and assertions in this test.
 * Steps: Follow the Inspect assigned available truck and eligible orders flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - Inspect assigned available truck and eligible orders", async ({
  page: p,
}) =>
  inspect(p, async () => {
    const f = await open(p);
    const t = f.trucks.find(
      (t) => t.status === "AVAILABLE" && t.assignedOrderCount > 0,
    );
    expect(t).toBeDefined();
    await detail(p, t!);
    const b = main(p)
      .getByRole("button", { name: "Assign Orders", exact: true })
      .first();
    if ((await b.isVisible()) && (await b.isEnabled())) {
      await b.click();
      await p.waitForTimeout(1500);
      await snapshot(p, "ASSIGN ORDERS EXISTING ASSIGNMENT");
    }
  }));
