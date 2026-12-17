import {
  test,
  expect,
  type Page,
  type Locator,
  type Response,
} from "@playwright/test";
import { openAssetList } from "../../../helpers/asset-list-filter.helper";
import { protectAssetEditRequests } from "../../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });
test.describe.configure({ timeout: 90000 });
type Kind = "Manufacturer" | "Capacity" | "Valve";
type RecordItem = {
  id: number;
  name: string;
  active: boolean;
  value?: string;
  unit?: string;
  code?: string;
};
type Data = {
  items: RecordItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};
type Writes = Awaited<ReturnType<typeof protectAssetEditRequests>>;
const kinds: Kind[] = ["Manufacturer", "Capacity", "Valve"];
const config = {
  Manufacturer: {
    path: "/api/proxy/manufacturers",
    prefix: "mfr",
    headers: ["Manufacturer", "Status", "Actions"],
  },
  Capacity: {
    path: "/api/proxy/capacities",
    prefix: "cap",
    headers: ["Capacity", "Value", "Status", "Actions"],
  },
  Valve: {
    path: "/api/proxy/valves",
    prefix: "valve",
    headers: ["Valve", "Status", "Actions"],
  },
};
const main = (page: Page) => page.getByRole("main");
const rows = (page: Page) =>
  main(page)
    .getByRole("table")
    .locator("tbody tr")
    .filter({ has: page.locator("button:has(svg.lucide-pencil-line)") });
function matches(r: Response, kind: Kind, limit: string) {
  const u = new URL(r.url());
  return (
    u.pathname === config[kind].path &&
    r.request().method() === "GET" &&
    u.searchParams.get("limit") === limit
  );
}
async function read(r: Response): Promise<Data> {
  expect(r.status()).toBe(200);
  const body = await r.json();
  expect(body.success).toBe(true);
  expect(Array.isArray(body.data.items)).toBe(true);
  return body.data;
}
async function openSection(page: Page, kind: Kind) {
  await openAssetList(page);
  const [response] = await Promise.all([
    page.waitForResponse((r) => matches(r, "Manufacturer", "100"), {
      timeout: 20000,
    }),
    page
      .getByRole("navigation")
      .getByRole("button", { name: "Asset Specifications", exact: true })
      .click(),
  ]);
  await expect(
    page.getByRole("heading", { name: "Asset Specifications", exact: true }),
  ).toBeVisible();
  let data = await read(response);
  if (kind !== "Manufacturer") {
    const [r] = await Promise.all([
      page.waitForResponse((r) => matches(r, kind, "20"), { timeout: 20000 }),
      main(page).getByRole("tab", { name: kind, exact: true }).click(),
    ]);
    data = await read(r);
  }
  await expect(
    main(page).getByRole("tab", { name: kind, exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(
    main(page).getByRole("button", { name: `Add ${kind}`, exact: true }),
  ).toBeEnabled();
  await expect(main(page).getByRole("table")).toBeVisible();
  await expect(rows(page)).toHaveCount(data.items.length);
  console.log(kind, JSON.stringify(data));
  return data;
}
function expectedCells(kind: Kind, item: RecordItem) {
  return [
    item.name,
    ...(kind === "Capacity"
      ? [`${item.value ?? ""} ${item.unit ?? ""}`.trim()]
      : []),
    item.active ? "Active" : "Inactive",
    "",
  ];
}
async function validateList(page: Page, kind: Kind, data: Data) {
  await expect(main(page).getByRole("columnheader")).toHaveText(
    config[kind].headers,
  );
  const expected = data.items
    .map((item) => JSON.stringify(expectedCells(kind, item)))
    .sort();
  await expect
    .poll(async () =>
      (
        await rows(page).evaluateAll((rs) =>
          rs.map((r) =>
            JSON.stringify(
              Array.from(r.querySelectorAll("td")).map(
                (c) => c.textContent?.trim() ?? "",
              ),
            ),
          ),
        )
      ).sort(),
    )
    .toEqual(expected);
  expect(new Set(data.items.map((i) => i.id)).size).toBe(data.items.length);
  if (kind !== "Manufacturer") {
    await expect(main(page).getByRole("combobox")).toContainText("20");
    if (data.pagination.totalPages === 1 && data.pagination.total > 0) {
      await expect(main(page)).toContainText(
        new RegExp(`1[–-]${data.pagination.total} of ${data.pagination.total}`),
      );
    }
  }
}
async function form(page: Page, kind: Kind, edit = false) {
  const dialog = page.getByRole("dialog", {
    name: `${edit ? "Edit" : "Add"} ${kind}`,
    exact: true,
  });
  await expect(dialog).toBeVisible();
  const name = dialog.locator(`#${config[kind].prefix}-name`);
  await expect(name).toBeEditable();
  return {
    dialog,
    name,
    value: dialog.locator("#cap-value"),
    unit: dialog.locator("#cap-unit"),
    active: dialog.getByRole("checkbox"),
    save: dialog.getByRole("button", {
      name: edit ? "Save Changes" : `Create ${kind}`,
      exact: true,
    }),
    cancel: dialog.getByRole("button", { name: "Cancel", exact: true }),
  };
}
async function create(page: Page, kind: Kind) {
  await main(page)
    .getByRole("button", { name: `Add ${kind}`, exact: true })
    .click();
  const f = await form(page, kind);
  await expect(f.name).toHaveValue("");
  await expect(f.dialog.getByRole("textbox")).toHaveCount(
    kind === "Capacity" ? 3 : 1,
  );
  if (kind === "Capacity") {
    await expect(f.value).toHaveValue("");
    await expect(f.unit).toHaveValue("");
  }
  return f;
}
async function edit(page: Page, kind: Kind, item: RecordItem) {
  const row = rows(page).filter({
    has: page.getByRole("cell", { name: item.name, exact: true }),
  });
  await expect(row).toHaveCount(1);
  await row.locator("button:has(svg.lucide-pencil-line)").click();
  const f = await form(page, kind, true);
  await expect(f.name).toHaveValue(item.name);
  if (kind === "Capacity") {
    await expect(f.value).toHaveValue(item.value ?? "");
    await expect(f.unit).toHaveValue(item.unit ?? "");
  }
  if (item.active) await expect(f.active).toBeChecked();
  else await expect(f.active).not.toBeChecked();
  return f;
}
function unique(data: Data) {
  const item = data.items.find(
    (i) => data.items.filter((j) => j.name === i.name).length === 1,
  );
  if (!item)
    throw new Error(
      "No uniquely named record available for safe edit selection",
    );
  return item;
}
function values(kind: Kind) {
  return {
    name: `AUTO-AS-${Date.now()}`,
    ...(kind === "Capacity" ? { value: "20", unit: "lb" } : {}),
  };
}
async function fill(
  f: Awaited<ReturnType<typeof form>>,
  data: { name: string; value?: string; unit?: string },
) {
  await f.name.fill(data.name);
  if (data.value !== undefined) await f.value.fill(data.value);
  if (data.unit !== undefined) await f.unit.fill(data.unit);
}
async function cancel(f: Awaited<ReturnType<typeof form>>) {
  await f.cancel.click();
  await expect(f.dialog).toBeHidden();
}
async function noWrite(
  page: Page,
  f: Awaited<ReturnType<typeof form>>,
  writes: Writes,
) {
  const start = writes.length;
  if (await f.save.isEnabled()) await f.save.click();
  await page.waitForTimeout(1200);
  console.log(
    "Invalid form:",
    await page.locator("body").ariaSnapshot(),
    "writes:",
    JSON.stringify(writes.slice(start)),
  );
  expect.soft(writes.slice(start)).toHaveLength(0);
  await expect.soft(f.dialog).toBeVisible();
  if (await f.dialog.isVisible()) await cancel(f);
}
async function capture(
  page: Page,
  save: Locator,
  writes: Writes,
  kind: Kind,
  item?: RecordItem,
) {
  const start = writes.length;
  await expect(save).toBeEnabled();
  await save.click();
  await expect
    .poll(() => writes.length, { timeout: 8000 })
    .toBeGreaterThan(start);
  const captured = writes.slice(start);
  console.log(
    "CAPTURED SPECIFICATION WRITES:",
    JSON.stringify(captured, null, 2),
  );
  await test.info().attach("specification-writes", {
    body: JSON.stringify(captured, null, 2),
    contentType: "application/json",
  });
  const endpoint = config[kind].path + (item ? `/${item.id}` : "");
  const write = captured.find(
    (w) =>
      w.origin === new URL(page.url()).origin &&
      w.endpoint === endpoint &&
      (item ? ["PATCH", "PUT"].includes(w.method) : w.method === "POST"),
  );
  expect(write, `Expected intercepted write to ${endpoint}`).toBeDefined();
  if (!write) throw new Error("Expected write missing");
  return write;
}
async function mandatory(page: Page, kind: Kind, writes: Writes) {
  const good = values(kind);
  const scenarios =
    kind === "Capacity"
      ? [
          { ...good, name: "" },
          { ...good, value: "" },
          { ...good, unit: "" },
          { ...good, name: "   " },
          { ...good, value: "   " },
          { ...good, unit: "   " },
        ]
      : [{ name: "" }, { name: "   " }];
  for (const scenario of scenarios) {
    const f = await create(page, kind);
    await fill(f, scenario);
    await noWrite(page, f, writes);
  }
}
async function creation(page: Page, kind: Kind, writes: Writes) {
  const f = await create(page, kind);
  const expected = values(kind);
  await fill(f, expected);
  const w = await capture(page, f.save, writes, kind);
  expect(w.payload).toEqual(expect.objectContaining(expected));
}
async function update(page: Page, kind: Kind, data: Data, writes: Writes) {
  const item = unique(data);
  let f = await edit(page, kind, item);
  const expected = { ...values(kind), active: !item.active };
  await fill(f, expected);
  await f.active.setChecked(expected.active);
  await cancel(f);
  f = await edit(page, kind, item);
  expect(writes).toHaveLength(0);
  await fill(f, expected);
  await f.active.setChecked(expected.active);
  const w = await capture(page, f.save, writes, kind, item);
  expect(w.payload).toEqual(expect.objectContaining(expected));
}

/**
 * Test ID: AS-01
 * Role: Admin
 * Module: Asset Specifications
 * Objective: Verify AS-01 - Screen and tabs using the explicit actions and assertions in this test.
 * Steps: Follow the AS-01 - Screen and tabs flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - AS-01 - Screen and tabs", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  for (const kind of kinds) {
    await openSection(page, kind);
    await expect(main(page).getByRole("searchbox")).toBeVisible();
  }
  expect(writes).toHaveLength(0);
});
/**
 * Test ID: AS-02
 * Role: Admin
 * Module: Asset Specifications
 * Objective: Verify AS-02 - Manufacturer API and table using the explicit actions and assertions in this test.
 * Steps: Follow the AS-02 - Manufacturer API and table flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - AS-02 - Manufacturer API and table", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  await validateList(
    page,
    "Manufacturer",
    await openSection(page, "Manufacturer"),
  );
  expect(writes).toHaveLength(0);
});
/**
 * Test ID: AS-03
 * Role: Admin
 * Module: Asset Specifications
 * Objective: Verify AS-03 - Manufacturer search and reset using the explicit actions and assertions in this test.
 * Steps: Follow the AS-03 - Manufacturer search and reset flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - AS-03 - Manufacturer search and reset", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const data = await openSection(page, "Manufacturer");
  const item = unique(data);
  const search = main(page).getByRole("searchbox");
  await search.fill(item.name);
  const matches = data.items
    .filter((i) => i.name.toLowerCase().includes(item.name.toLowerCase()))
    .map((i) => i.name)
    .sort();
  await expect
    .poll(async () =>
      (await rows(page).locator("td:first-child").allTextContents())
        .map((s) => s.trim())
        .sort(),
    )
    .toEqual(matches);
  await search.fill(`NO-AS-${Date.now()}`);
  await expect(rows(page)).toHaveCount(0);
  await search.clear();
  await expect(rows(page)).toHaveCount(data.items.length);
  await validateList(page, "Manufacturer", data);
  expect(writes).toHaveLength(0);
});
/**
 * Test ID: AS-04
 * Role: Admin
 * Module: Asset Specifications
 * Objective: Verify AS-04 - Manufacturer create and cancel using the explicit actions and assertions in this test.
 * Steps: Follow the AS-04 - Manufacturer create and cancel flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - AS-04 - Manufacturer create and cancel", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  await openSection(page, "Manufacturer");
  let f = await create(page, "Manufacturer");
  await f.name.fill(values("Manufacturer").name);
  await cancel(f);
  f = await create(page, "Manufacturer");
  await f.dialog.getByRole("button", { name: "Close", exact: true }).click();
  await expect(f.dialog).toBeHidden();
  expect(writes).toHaveLength(0);
});
/**
 * Test ID: AS-05
 * Role: Admin
 * Module: Asset Specifications
 * Objective: Verify AS-05 - Manufacturer mandatory name using the explicit actions and assertions in this test.
 * Steps: Follow the AS-05 - Manufacturer mandatory name flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - AS-05 - Manufacturer mandatory name", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  await openSection(page, "Manufacturer");
  await mandatory(page, "Manufacturer", writes);
});
/**
 * Test ID: AS-06
 * Role: Admin
 * Module: Asset Specifications
 * Objective: Verify AS-06 - Manufacturer creation payload using the explicit actions and assertions in this test.
 * Steps: Follow the AS-06 - Manufacturer creation payload flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The captured request payload matches the asserted contract; the intercepted request is not a persistent application change.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - AS-06 - Manufacturer creation payload", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  await openSection(page, "Manufacturer");
  await creation(page, "Manufacturer", writes);
});
/**
 * Test ID: AS-07
 * Role: Admin
 * Module: Asset Specifications
 * Objective: Verify AS-07 - Manufacturer edit and update using the explicit actions and assertions in this test.
 * Steps: Follow the AS-07 - Manufacturer edit and update flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - AS-07 - Manufacturer edit and update", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  await update(
    page,
    "Manufacturer",
    await openSection(page, "Manufacturer"),
    writes,
  );
});
/**
 * Test ID: AS-08
 * Role: Admin
 * Module: Asset Specifications
 * Objective: Verify AS-08 - Capacity API and table using the explicit actions and assertions in this test.
 * Steps: Follow the AS-08 - Capacity API and table flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - AS-08 - Capacity API and table", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  await validateList(page, "Capacity", await openSection(page, "Capacity"));
  expect(writes).toHaveLength(0);
});
/**
 * Test ID: AS-09
 * Role: Admin
 * Module: Asset Specifications
 * Objective: Verify AS-09 - Capacity mandatory fields using the explicit actions and assertions in this test.
 * Steps: Follow the AS-09 - Capacity mandatory fields flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - AS-09 - Capacity mandatory fields", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  await openSection(page, "Capacity");
  await mandatory(page, "Capacity", writes);
});
/**
 * Test ID: AS-10
 * Role: Admin
 * Module: Asset Specifications
 * Objective: Verify AS-10 - Capacity creation payload using the explicit actions and assertions in this test.
 * Steps: Follow the AS-10 - Capacity creation payload flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The captured request payload matches the asserted contract; the intercepted request is not a persistent application change.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - AS-10 - Capacity creation payload", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  await openSection(page, "Capacity");
  await creation(page, "Capacity", writes);
});
/**
 * Test ID: AS-11
 * Role: Admin
 * Module: Asset Specifications
 * Objective: Verify AS-11 - Capacity edit and update using the explicit actions and assertions in this test.
 * Steps: Follow the AS-11 - Capacity edit and update flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - AS-11 - Capacity edit and update", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  await update(page, "Capacity", await openSection(page, "Capacity"), writes);
});
/**
 * Test ID: AS-12
 * Role: Admin
 * Module: Asset Specifications
 * Objective: Verify AS-12 - Valve API and table using the explicit actions and assertions in this test.
 * Steps: Follow the AS-12 - Valve API and table flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - AS-12 - Valve API and table", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  await validateList(page, "Valve", await openSection(page, "Valve"));
  expect(writes).toHaveLength(0);
});
/**
 * Test ID: AS-13
 * Role: Admin
 * Module: Asset Specifications
 * Objective: Verify AS-13 - Valve mandatory fields and creation payload using the explicit actions and assertions in this test.
 * Steps: Follow the AS-13 - Valve mandatory fields and creation payload flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The captured request payload matches the asserted contract; the intercepted request is not a persistent application change.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - AS-13 - Valve mandatory fields and creation payload", async ({
  page,
}) => {
  const writes = await protectAssetEditRequests(page);
  await openSection(page, "Valve");
  await mandatory(page, "Valve", writes);
  await creation(page, "Valve", writes);
});
/**
 * Test ID: AS-14
 * Role: Admin
 * Module: Asset Specifications
 * Objective: Verify AS-14 - Valve edit and update using the explicit actions and assertions in this test.
 * Steps: Follow the AS-14 - Valve edit and update flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - AS-14 - Valve edit and update", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  await update(page, "Valve", await openSection(page, "Valve"), writes);
});
