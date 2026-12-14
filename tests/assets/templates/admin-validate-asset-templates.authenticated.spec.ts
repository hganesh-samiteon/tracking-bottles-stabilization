import { test, expect, type Page, type Locator } from "@playwright/test";
import { openAssetList } from "../../../helpers/asset-list-filter.helper";
import {
  protectAssetEditRequests,
  selectEditOption,
  snapshotEditForm,
} from "../../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });
test.describe.configure({ timeout: 90000 });
const endpoint = "/api/proxy/asset-batch-configs";
const headers = [
  "Name",
  "Bottle/Pallet",
  "Asset Type",
  "Product / Model",
  "Manufacturer",
  "Valve",
  "Capacity",
  "Mfg Date",
  "Status",
  "Actions",
];
type Ref = { id: number; name: string; code?: string };
type Template = {
  id: number;
  name: string;
  isPallet: boolean;
  active: boolean;
  assetTypeId: number;
  manufacturerId: number;
  capacityId: number | null;
  valveId: number | null;
  productId: number | null;
  assetType: Ref;
  manufacturer: Ref;
  valve: Ref | null;
  capacity: Ref | null;
  product: { skuCode: string; bottlingSkuCode: string } | null;
  modelNo: string | null;
  mfgDate: string | null;
};
type Writes = Awaited<ReturnType<typeof protectAssetEditRequests>>;

async function openTemplates(page: Page) {
  await openAssetList(page);
  const [response] = await Promise.all([
    page.waitForResponse(
      (r) =>
        new URL(r.url()).pathname === endpoint &&
        r.request().method() === "GET",
    ),
    page
      .getByRole("navigation")
      .getByRole("button", { name: "Asset Templates", exact: true })
      .click(),
  ]);
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.success).toBe(true);
  const items = body.data.items as Template[];
  expect(Array.isArray(items)).toBe(true);
  const main = page.getByRole("main");
  const table = main.getByRole("table");
  await expect(
    page.getByRole("heading", { name: "Asset Templates", exact: true }),
  ).toBeVisible();
  await expect(table).toBeVisible();
  const rows = table
    .locator("tbody tr")
    .filter({ has: page.locator("button:has(svg.lucide-pencil-line)") });
  await expect(rows).toHaveCount(items.length);
  const search = main.getByRole("searchbox");
  const filter = main.getByRole("combobox").first();
  return {
    items,
    main,
    table,
    rows,
    search,
    filter,
    total: body.data.pagination.total as number,
  };
}
function names(items: Template[]) {
  return items.map((t) => t.name).sort();
}
async function assertNames(rows: Locator, expected: string[]) {
  await expect
    .poll(async () =>
      (await rows.locator("td:first-child").allTextContents())
        .map((x) => x.trim())
        .sort(),
    )
    .toEqual([...expected].sort());
}
function templateRow(page: Page, name: string) {
  return page
    .getByRole("main")
    .getByRole("table")
    .getByRole("row")
    .filter({ has: page.getByRole("cell", { name, exact: true }) });
}
function firstTemplate(items: Template[]) {
  const item = items.find((t) => !t.isPallet);
  if (!item)
    throw new Error("A cylinder template is required for this scenario");
  return item;
}
async function selectKind(
  page: Page,
  filter: Locator,
  kind: "Cylinder" | "Pallet" | "All",
) {
  await filter.click();
  const opts = page.getByRole("option").filter({ visible: true });
  await expect.poll(() => opts.count()).toBeGreaterThan(0);
  console.log("Filter options:", await opts.allTextContents());
  const pattern =
    kind === "All"
      ? /^All Types$/i
      : kind === "Cylinder"
        ? /^(Cylinders?|Bottles?)$/i
        : /^Pallets?$/i;
  const option = opts.filter({ hasText: pattern });
  await expect(option).toHaveCount(1);
  await option.click();
  await expect(filter.locator('[data-slot="select-value"]')).toHaveText(
    pattern,
  );
}
async function createForm(page: Page, pallet = false) {
  await page
    .getByRole("main")
    .getByRole("button", { name: "Add Asset Template", exact: true })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Create Asset Template",
    exact: true,
  });
  await expect(dialog).toBeVisible();
  if (pallet)
    await dialog.getByRole("radio", { name: "Pallet", exact: true }).check();
  await expect(
    dialog.getByRole("radio", {
      name: pallet ? "Pallet" : "Cylinder",
      exact: true,
    }),
  ).toBeChecked();
  return {
    dialog,
    name: dialog.getByPlaceholder("e.g. Argon 252cf — Luxfer CGA580"),
    combos: dialog.getByRole("combobox"),
    dates: dialog.getByPlaceholder("MM/DD/YYYY"),
    save: dialog.getByRole("button", {
      name: "Create Asset Template",
      exact: true,
    }),
  };
}
async function cancel(dialog: Locator) {
  await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(dialog).toBeHidden();
}
type LookupItem = Ref & {
  isPallet?: boolean;
  assetTypeId?: number;
  skuCode?: string;
  bottlingSkuCode?: string;
  productCode?: string;
  unit?: string;
};

const lookupCache = new WeakMap<Page, Map<string, LookupItem[]>>();

function captureTemplateLookups(page: Page) {
  const cache = new Map<string, LookupItem[]>();

  lookupCache.set(page, cache);

  const endpoints = [
    "/api/proxy/asset-types",
    "/api/proxy/manufacturers",
    "/api/proxy/products",
    "/api/proxy/capacities",
    "/api/proxy/valves",
  ];

  page.on("response", async (response) => {
    const url = new URL(response.url());

    if (
      url.origin !== new URL(page.url()).origin ||
      !endpoints.includes(url.pathname) ||
      response.request().method() !== "GET" ||
      response.status() !== 200
    ) {
      return;
    }

    try {
      const body = await response.json();

      const key = url.pathname === "/api/proxy/products" ? "products" : "items";

      const items = body.data?.[key];

      if (body.success && Array.isArray(items)) {
        const cacheKey =
          url.pathname +
          (url.pathname === "/api/proxy/asset-types"
            ? `:${url.searchParams.get("isPallet") ?? "all"}`
            : "");

        cache.set(cacheKey, items);

        console.log("Captured lookup:", {
          endpoint: cacheKey,
          records: items.length,
        });
      }
    } catch {
      console.log("Unable to parse lookup:", url.pathname);
    }
  });
}

async function lookup(
  page: Page,
  path: string,
  key = "items",
): Promise<LookupItem[]> {
  const url = new URL(path, page.url());

  const cache = lookupCache.get(page);

  if (!cache) {
    throw new Error("Template lookup capture was not initialized.");
  }

  const cacheKey =
    url.pathname +
    (url.pathname === "/api/proxy/asset-types"
      ? `:${url.searchParams.get("isPallet") ?? "all"}`
      : "");

  await expect
    .poll(() => cache.has(cacheKey), {
      timeout: 15000,
      message: `Waiting for authenticated lookup: ${cacheKey}`,
    })
    .toBe(true);

  const items = cache.get(cacheKey);

  if (!items) {
    throw new Error(`Lookup data missing: ${cacheKey}`);
  }

  expect(Array.isArray(items)).toBe(true);

  console.log("Reusing browser lookup:", {
    endpoint: cacheKey,
    key,
    records: items.length,
  });

  return items;
}
async function fillCreate(
  page: Page,
  form: Awaited<ReturnType<typeof createForm>>,
  pallet: boolean,
) {
  const name = `AUTO-AT-${Date.now()}`;
  await form.name.fill(name);
  const types = await lookup(
    page,
    "/api/proxy/asset-types?limit=200&active=true",
  );
  const manufacturers = await lookup(
    page,
    "/api/proxy/manufacturers?limit=200&active=true",
  );
  const type = types.find(
    (t) => t.isPallet === pallet && (pallet || t.name === "OX-252"),
  );
  const manufacturer = manufacturers[0];
  if (!type || !manufacturer)
    throw new Error("Required template lookup data missing");
  await selectEditOption(page, form.combos.nth(0), type.name);
  const expected: Record<string, unknown> = {
    name,
    assetTypeId: type.id,
    manufacturerId: manufacturer.id,
    isPallet: pallet,
  };
  if (pallet) {
    await selectEditOption(page, form.combos.nth(1), manufacturer.name);
  } else {
    const products = await lookup(
      page,
      "/api/proxy/products?page=1&limit=100",
      "products",
    );
    const product = products.find((p) => p.assetTypeId === type.id);
    const capacity = (
      await lookup(page, "/api/proxy/capacities?limit=200&active=true")
    )[0];
    const valve = (
      await lookup(page, "/api/proxy/valves?limit=200&active=true")
    ).find((v) => v.name === "fall");
    if (!product || !capacity || !valve)
      throw new Error("Cylinder lookup data missing");
    // Product and valve display labels may use SKU/code instead of name.
    for (const [index, candidates] of [
      [1, [product.skuCode, product.bottlingSkuCode, product.name]],
      [2, [manufacturer.name]],
      [3, [capacity.name, `${capacity.name} (${capacity.unit})`]],
      [4, [valve.name, valve.code]],
    ] as [number, (string | undefined)[]][]) {
      const combo = form.combos.nth(index);
      await expect(combo).toBeEnabled();
      await combo.click();
      const options = page.getByRole("option").filter({ visible: true });
      await expect.poll(() => options.count()).toBeGreaterThan(0);
      const texts = (await options.allTextContents()).map((s) => s.trim());
      console.log("Template dropdown options:", texts);
      const label = texts.find((t) => candidates.includes(t));
      if (!label)
        throw new Error(`No exact lookup match: ${JSON.stringify(candidates)}`);
      await page.getByRole("option", { name: label, exact: true }).click();
    }
    for (const [i, date] of [
      "01/15/2020",
      "01/15/2025",
      "01/15/2030",
    ].entries()) {
      await form.dates.nth(i).fill(date);
      await form.dates.nth(i).press("Tab");
      await expect(form.dates.nth(i)).toHaveValue(date);
    }
    Object.assign(expected, {
      productCode: product.skuCode,
      active: true,
      capacityId: capacity.id,
      valveId: valve.id,
      mfgDate: "2020-01-15",
      lastTestDate: "2025-01-15",
      retestDate: "2030-01-15",
    });
  }
  return expected;
}
async function capture(page: Page, button: Locator, writes: Writes) {
  const start = writes.length;
  await expect(button).toBeEnabled();
  await button.click();
  try {
    await expect
      .poll(() => writes.length, { timeout: 8000 })
      .toBeGreaterThan(start);
  } catch (e) {
    console.log(await page.locator("body").ariaSnapshot());
    throw e;
  }
  const captured = writes.slice(start);
  console.log("CAPTURED TEMPLATE WRITES:", JSON.stringify(captured, null, 2));
  const write = captured.find(
    (w) =>
      w.origin === new URL(page.url()).origin &&
      (w.endpoint === endpoint || w.endpoint.startsWith(endpoint + "/")),
  );
  expect(write).toBeDefined();
  if (!write) throw new Error("Template write not found");
  return write;
}
async function openEdit(page: Page, item: Template) {
  const row = templateRow(page, item.name);
  await expect(row).toHaveCount(1);
  await row.locator("button:has(svg.lucide-pencil-line)").click();
  const dialog = page.getByRole("dialog").filter({ visible: true });
  await expect(dialog).toHaveCount(1);
  console.log("EDIT TEMPLATE:", await dialog.ariaSnapshot());
  const name = dialog.getByRole("textbox").first();
  await expect(name).toHaveValue(item.name);
  return { dialog, name };
}

test("Admin - AT-01 - Template screen access", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const s = await openTemplates(page);
  expect(new URL(page.url()).searchParams.get("view")).toBe("Asset Templates");
  await expect(s.search).toBeVisible();
  await expect(s.filter).toBeEnabled();
  await expect(
    s.main.getByRole("button", { name: "Add Asset Template", exact: true }),
  ).toBeEnabled();
  expect(writes).toHaveLength(0);
});
test("Admin - AT-02 - Table headers and actions", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const s = await openTemplates(page);
  await expect(s.table.getByRole("columnheader")).toHaveText(headers);
  expect(s.items.length).toBeGreaterThan(0);
  for (const row of await s.rows.all()) {
    await expect(row.getByRole("cell")).toHaveCount(10);
    await expect(
      row.locator("button:has(svg.lucide-pencil-line)"),
    ).toBeEnabled();
    await expect(row.locator("button:has(svg.lucide-trash-2)")).toBeEnabled();
  }
  expect(writes).toHaveLength(0);
});
test("Admin - AT-03 - API and table consistency", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const s = await openTemplates(page);
  expect(s.items.length).toBeGreaterThan(0);
  expect(new Set(s.items.map((t) => t.id)).size).toBe(s.items.length);
  for (const t of s.items) {
    const row = templateRow(page, t.name);
    await expect(row).toHaveCount(1);
    const cells = row.getByRole("cell");
    const expected = [
      t.name,
      t.isPallet ? "Pallet" : "Cylinder",
      t.assetType.name,
      t.product?.skuCode ?? t.modelNo,
      t.manufacturer.name,
      t.valve?.name,
      t.capacity?.name,
    ];
    for (const [i, v] of expected.entries())
      if (v != null) await expect(cells.nth(i)).toHaveText(v);
    if (t.mfgDate) {
      const d = new Date(t.mfgDate.slice(0, 10) + "T00:00:00Z");
      const date = `${d.toLocaleString("en-US", { month: "short", timeZone: "UTC" })} ${d.getUTCDate()} ${d.getUTCFullYear()}`;
      await expect(cells.nth(7)).toHaveText(date);
    }
    await expect(cells.nth(8)).toHaveText(t.active ? "Active" : "Inactive");
  }
  expect(writes).toHaveLength(0);
});
test("Admin - AT-04 - Search template name", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const s = await openTemplates(page);
  const item = firstTemplate(s.items);
  await s.search.fill(item.name);
  await expect(templateRow(page, item.name)).toBeVisible();
  await expect
    .poll(async () =>
      (await s.rows.allTextContents()).every((x) =>
        x.toLowerCase().includes(item.name.toLowerCase()),
      ),
    )
    .toBe(true);
  expect(writes).toHaveLength(0);
});
test("Admin - AT-05 - Invalid search", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const s = await openTemplates(page);
  await s.search.fill(`NO-MATCH-${Date.now()}`);
  await expect(s.rows).toHaveCount(0);
  console.log(await s.main.ariaSnapshot());
  expect(writes).toHaveLength(0);
});
test("Admin - AT-06 - Clear search", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const s = await openTemplates(page);
  await s.search.fill(`NO-MATCH-${Date.now()}`);
  await expect(s.rows).toHaveCount(0);
  await s.search.clear();
  await assertNames(s.rows, names(s.items));
  expect(writes).toHaveLength(0);
});
for (const [id, kind] of [
  ["AT-07", "Cylinder"],
  ["AT-08", "Pallet"],
] as const) {
  test(`Admin - ${id} - ${kind} filter`, async ({ page }) => {
    const writes = await protectAssetEditRequests(page);
    const s = await openTemplates(page);
    expect(s.total).toBe(s.items.length); // Baseline fits on one page.
    await selectKind(page, s.filter, kind);
    await assertNames(
      s.rows,
      names(s.items.filter((t) => t.isPallet === (kind === "Pallet"))),
    );
    console.log(await s.main.ariaSnapshot());
    expect(writes).toHaveLength(0);
  });
}
test("Admin - AT-09 - Restore All Types", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const s = await openTemplates(page);
  expect(s.total).toBe(s.items.length);
  await selectKind(page, s.filter, "Pallet");
  await assertNames(s.rows, names(s.items.filter((t) => t.isPallet)));
  await selectKind(page, s.filter, "All");
  await assertNames(s.rows, names(s.items));
  expect(writes).toHaveLength(0);
});
for (const [id, pallet] of [
  ["AT-10", false],
  ["AT-11", true],
] as const) {
  test(`Admin - ${id} - ${pallet ? "Pallet" : "Cylinder"} creation form`, async ({
    page,
  }) => {
    const writes = await protectAssetEditRequests(page);
    await openTemplates(page);
    const form = await createForm(page, pallet);
    await expect(form.name).toHaveValue("");
    await expect(form.combos).toHaveCount(pallet ? 2 : 5);
    await expect(form.dates).toHaveCount(pallet ? 0 : 3);
    await expect(form.save).toBeVisible();
    const original = await snapshotEditForm(form.dialog);
    await form.name.fill("Unsaved template");
    await cancel(form.dialog);
    const reopened = await createForm(page, pallet);
    expect(await snapshotEditForm(reopened.dialog)).toEqual(original);
    await cancel(reopened.dialog);
    expect(writes).toHaveLength(0);
  });
}
test("Admin - AT-12 - Mandatory fields prevent submission", async ({
  page,
}) => {
  const writes = await protectAssetEditRequests(page);
  await openTemplates(page);
  for (const pallet of [false, true]) {
    const form = await createForm(page, pallet);
    if (await form.save.isEnabled()) await form.save.click();
    await page.waitForTimeout(1500);
    await expect(form.dialog).toBeVisible();
    expect(writes).toHaveLength(0);
    console.log(await form.dialog.ariaSnapshot());
    await cancel(form.dialog);
  }
});
test("Admin - AT-13 - Creation payloads", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);

  // Capture authenticated browser API responses
  // before navigating to the Templates screen.
  captureTemplateLookups(page);

  for (const pallet of [false, true]) {
    await openTemplates(page);

    const form = await createForm(page, pallet);

    const expected = await fillCreate(page, form, pallet);

    console.log("\n========== FINAL TEMPLATE FORM ==========");

    console.log(await form.dialog.ariaSnapshot());

    const write = await capture(page, form.save, writes);

    expect.soft(write.method).toBe("POST");

    expect.soft(write.endpoint).toBe(endpoint);

    expect.soft(write.payload).toEqual(expect.objectContaining(expected));

    console.log(
      `${pallet ? "Pallet" : "Cylinder"} template payload intercepted`,
    );
  }
});
test("Admin - AT-14 - Existing template edit and reset", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const s = await openTemplates(page);
  const item = firstTemplate(s.items);
  const form = await openEdit(page, item);
  const original = await snapshotEditForm(form.dialog);
  await form.name.fill("Unsaved template edit");
  await cancel(form.dialog);
  const reopened = await openEdit(page, item);
  expect(await snapshotEditForm(reopened.dialog)).toEqual(original);
  await cancel(reopened.dialog);
  expect(writes).toHaveLength(0);
});
test("Admin - AT-15 - Template update request", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const s = await openTemplates(page);
  const item = firstTemplate(s.items);
  const form = await openEdit(page, item);
  const name = `AUTO-AT-EDIT-${Date.now()}`;
  await form.name.fill(name);
  await expect(form.name).toHaveValue(name);
  const save = form.dialog.getByRole("button", {
    name: /^(Save|Save Changes|Update|Update Asset Template|Update Template)$/i,
  });
  await expect(save).toHaveCount(1);
  const write = await capture(page, save, writes);
  expect(["PATCH", "PUT"]).toContain(write.method);
  expect(write.endpoint).toBe(`${endpoint}/${item.id}`);
  expect(write.payload).toEqual(expect.objectContaining({ name }));
});
test("Admin - AT-16 - Delete cancellation safety", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const s = await openTemplates(page);
  const item = firstTemplate(s.items);
  const row = templateRow(page, item.name);
  const original = await row.ariaSnapshot();
  // Handle native confirmation dialogs without accepting deletion.
  let nativeMessage = "";
  const handler = async (d: import("@playwright/test").Dialog) => {
    nativeMessage = d.message();
    await d.dismiss();
  };
  page.on("dialog", handler);
  try {
    await row.locator("button:has(svg.lucide-trash-2)").click();
    const dialog = page
      .getByRole("dialog")
      .or(page.getByRole("alertdialog"))
      .filter({ visible: true });
    await expect
      .poll(async () => Boolean(nativeMessage) || (await dialog.count()) > 0, {
        timeout: 5000,
      })
      .toBe(true);
    if (!nativeMessage) {
      console.log(await dialog.ariaSnapshot());
      await cancel(dialog);
    } else console.log("Native confirmation dismissed:", nativeMessage);
    await expect(row).toBeVisible();
    expect(await row.ariaSnapshot()).toBe(original);
    expect(writes).toHaveLength(0);
  } finally {
    page.off("dialog", handler);
  }
});
