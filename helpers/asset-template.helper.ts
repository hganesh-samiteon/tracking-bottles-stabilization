import { expect, type Page, type Locator} from "@playwright/test";
import { openAssetList } from "./asset-list-filter.helper";
import {
  protectAssetEditRequests,
  selectEditOption,
  snapshotEditForm,
} from "./asset-edit.helper";

export { protectAssetEditRequests, selectEditOption, snapshotEditForm };

export const endpoint = "/api/proxy/asset-batch-configs";
export const headers = [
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
export type Ref = { id: number; name: string; code?: string };
export type Template = {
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
export type Writes = Awaited<ReturnType<typeof protectAssetEditRequests>>;

export async function openTemplates(page: Page) {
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
export function names(items: Template[]) {
  return items.map((t) => t.name).sort();
}
export async function assertNames(rows: Locator, expected: string[]) {
  await expect
    .poll(async () =>
      (await rows.locator("td:first-child").allTextContents())
        .map((x) => x.trim())
        .sort(),
    )
    .toEqual([...expected].sort());
}
export function templateRow(page: Page, name: string) {
  return page
    .getByRole("main")
    .getByRole("table")
    .getByRole("row")
    .filter({ has: page.getByRole("cell", { name, exact: true }) });
}
export function firstTemplate(items: Template[]) {
  const item = items.find((t) => !t.isPallet);
  if (!item)
    throw new Error("A cylinder template is required for this scenario");
  return item;
}
export async function selectKind(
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
export async function createForm(page: Page, pallet = false) {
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
export async function cancel(dialog: Locator) {
  await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(dialog).toBeHidden();
}
export type LookupItem = Ref & {
  isPallet?: boolean;
  assetTypeId?: number;
  skuCode?: string;
  bottlingSkuCode?: string;
  productCode?: string;
  unit?: string;
};

export const lookupCache = new WeakMap<Page, Map<string, LookupItem[]>>();

export function captureTemplateLookups(page: Page) {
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

export async function lookup(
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
export async function fillCreate(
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
export async function capture(page: Page, button: Locator, writes: Writes) {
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
export async function openEdit(page: Page, item: Template) {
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

/**
 * Test ID: AT-01
 * Role: Admin
 * Module: Asset Templates
 * Objective: Verify the behavior described by this test title and its source assertions.
 * Steps: Execute the actions in the test body and validate UI/API/application behavior implemented there.
 * Expected Result: The test assertions pass and the observed behavior matches the declared scenario.
 * Data Safety: Authentication state and credentials; no credentials in source
 * Known Defect: Reference only where explicitly identified in the test or defect documentation.
 */
