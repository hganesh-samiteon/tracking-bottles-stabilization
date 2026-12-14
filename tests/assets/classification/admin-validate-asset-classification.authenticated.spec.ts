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
test.describe.configure({ timeout: 120000 });

type AssetType = {
  id: number;
  name: string;
  code: string;
  weightLbs: number | null;
  isPallet: boolean;
  active: boolean;
};
type Product = {
  id: number;
  name: string;
  skuCode: string;
  bottlingSkuCode: string | null;
  category: { name: string } | null;
  assetType: { id: number; name: string } | null;
  assetTypeId: number | null;
};
type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};
type TypeData = { items: AssetType[]; pagination: Pagination };
type ProductData = { products: Product[]; pagination: Pagination };
type Writes = Awaited<ReturnType<typeof protectAssetEditRequests>>;
const typePath = "/api/proxy/asset-types";
const productPath = "/api/proxy/products";
const main = (page: Page) => page.getByRole("main");
const typeRows = (page: Page) =>
  main(page)
    .getByRole("table")
    .locator("tbody tr")
    .filter({ has: page.locator("button:has(svg.lucide-pencil-line)") });
const productRows = (page: Page) =>
  main(page)
    .getByRole("table")
    .locator("tbody tr")
    .filter({
      has: page.locator(
        "button:has(svg.lucide-link-2), button:has(svg.lucide-link2)",
      ),
    });
const typeHeaders = [
  "Type",
  "Weight (lbs)",
  "Type Pallet",
  "Status",
  "Actions",
];
const productHeaders = [
  "Product",
  "SKU Code",
  "Bottling SKU",
  "Category",
  "Type",
  "Actions",
];
const uniqueName = () => `AUTO-AC-${Date.now()}`;

function matches(
  page: Page,
  response: Response,
  path: string,
  limit: string,
  unfiltered = false,
) {
  const url = new URL(response.url());
  return (
    url.origin === new URL(page.url()).origin &&
    url.pathname === path &&
    response.request().method() === "GET" &&
    url.searchParams.get("limit") === limit &&
    (!unfiltered || !url.searchParams.has("active"))
  );
}
async function read<T>(response: Response, key: string): Promise<T> {
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.success).toBe(true);
  expect(Array.isArray(body.data[key])).toBe(true);
  return body.data as T;
}
async function openTypes(page: Page) {
  await openAssetList(page);
  const [response] = await Promise.all([
    page.waitForResponse((r) => matches(page, r, typePath, "100", true), {
      timeout: 20000,
    }),
    page
      .getByRole("navigation")
      .getByRole("button", { name: "Asset Classification", exact: true })
      .click(),
  ]);
  const data = await read<TypeData>(response, "items");
  await expect(
    page.getByRole("heading", { name: "Asset Classification", exact: true }),
  ).toBeVisible();
  await expect(
    main(page).getByRole("tab", { name: "Type", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(
    main(page).getByRole("button", { name: "Add Type", exact: true }),
  ).toBeEnabled();
  await expect(main(page).getByRole("table")).toBeVisible();
  await expect(typeRows(page)).toHaveCount(data.items.length);
  console.log("TYPE API:", JSON.stringify(data));
  return data;
}
async function openProducts(page: Page) {
  const types = await openTypes(page);
  const [response] = await Promise.all([
    page.waitForResponse((r) => matches(page, r, productPath, "20"), {
      timeout: 20000,
    }),
    main(page).getByRole("tab", { name: "Product", exact: true }).click(),
  ]);
  const data = await read<ProductData>(response, "products");
  await expect(
    main(page).getByRole("tab", { name: "Product", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(main(page).getByRole("table")).toBeVisible();
  await expect(productRows(page)).toHaveCount(data.products.length);
  console.log("PRODUCT API:", JSON.stringify(data));
  return { types, data };
}
async function compareRows(rows: Locator, expected: string[][]) {
  await expect
    .poll(
      async () =>
        (
          await rows.evaluateAll((rs) =>
            rs.map((r) =>
              JSON.stringify(
                Array.from(r.querySelectorAll("td")).map(
                  (c) => c.textContent?.trim() ?? "",
                ),
              ),
            ),
          )
        ).sort(),
      { timeout: 15000 },
    )
    .toEqual(expected.map((r) => JSON.stringify(r)).sort());
}
const typeCells = (i: AssetType) => [
  i.name,
  i.weightLbs == null ? "—" : String(i.weightLbs),
  i.isPallet ? "Yes" : "No",
  i.active ? "Active" : "Inactive",
  "",
];
const productCells = (i: Product) => [
  i.name,
  i.skuCode,
  i.bottlingSkuCode ?? "—",
  i.category?.name ?? "—",
  i.assetType?.name ?? "—",
  "",
];
async function validateTypes(page: Page, data: TypeData) {
  await expect(main(page).getByRole("columnheader")).toHaveText(typeHeaders);
  await compareRows(typeRows(page), data.items.map(typeCells));
  expect(new Set(data.items.map((i) => i.id)).size).toBe(data.items.length);
}
async function validateProducts(page: Page, data: ProductData) {
  await expect(main(page).getByRole("columnheader")).toHaveText(productHeaders);
  await compareRows(productRows(page), data.products.map(productCells));
  expect(new Set(data.products.map((i) => i.id)).size).toBe(
    data.products.length,
  );
  if (data.pagination.totalPages === 1 && data.pagination.total > 0)
    await expect(main(page)).toContainText(
      new RegExp(`1[–-]${data.pagination.total} of ${data.pagination.total}`),
    );
}
function uniqueType(data: TypeData) {
  const item = data.items.find(
    (i) => data.items.filter((j) => j.name === i.name).length === 1,
  );
  if (!item) throw new Error("No uniquely named asset type available");
  return item;
}
async function typeForm(page: Page, edit = false) {
  const dialog = page.getByRole("dialog", {
    name: edit ? "Edit Type" : "Add Type",
    exact: true,
  });
  await expect(dialog).toBeVisible();
  const f = {
    dialog,
    name: dialog.locator("#typ-name"),
    weight: dialog.locator("#typ-weight"),
    pallet: dialog.locator("#typ-is-pallet"),
    active: dialog.getByRole("checkbox"),
    save: dialog.getByRole("button", {
      name: edit ? "Save Changes" : "Create Type",
      exact: true,
    }),
    cancel: dialog.getByRole("button", { name: "Cancel", exact: true }),
  };
  await expect(f.name).toBeEditable();
  await expect(f.weight).toBeEditable();
  return f;
}
type Form = Awaited<ReturnType<typeof typeForm>>;
async function assertPallet(f: Form, pallet: boolean) {
  await expect(f.pallet.locator('[data-slot="select-value"]')).toHaveText(
    pallet ? "Yes" : "No",
  );
}
async function selectPallet(page: Page, f: Form, pallet: boolean) {
  await f.pallet.click();
  await page
    .getByRole("option", { name: pallet ? "Yes" : "No", exact: true })
    .filter({ visible: true })
    .click();
  await assertPallet(f, pallet);
}
async function create(page: Page) {
  await main(page)
    .getByRole("button", { name: "Add Type", exact: true })
    .click();
  const f = await typeForm(page);
  await expect(f.name).toHaveValue("");
  await expect(f.weight).toHaveValue("");
  await assertPallet(f, false);
  return f;
}
async function edit(page: Page, item: AssetType) {
  const row = typeRows(page).filter({
    has: page.getByRole("cell", { name: item.name, exact: true }),
  });
  await expect(row).toHaveCount(1);
  await row.locator("button:has(svg.lucide-pencil-line)").click();
  const f = await typeForm(page, true);
  await expect(f.name).toHaveValue(item.name);
  await expect(f.weight).toHaveValue(
    item.weightLbs == null ? "" : String(item.weightLbs),
  );
  await assertPallet(f, item.isPallet);
  if (item.active) await expect(f.active).toBeChecked();
  else await expect(f.active).not.toBeChecked();
  return f;
}
async function cancel(f: Form) {
  await f.cancel.click();
  await expect(f.dialog).toBeHidden();
}
async function fill(
  page: Page,
  f: Form,
  values: { name: string; weightLbs: number | null; isPallet: boolean },
) {
  await f.name.fill(values.name);
  await f.weight.fill(values.weightLbs == null ? "" : String(values.weightLbs));
  await selectPallet(page, f, values.isPallet);
  await expect(f.name).toHaveValue(values.name);
  await expect(f.weight).toHaveValue(
    values.weightLbs == null ? "" : String(values.weightLbs),
  );
}
async function reject(page: Page, f: Form, writes: Writes) {
  const start = writes.length;
  if (await f.save.isEnabled()) await f.save.click();
  await page.waitForTimeout(1200);
  console.log(
    "INVALID FORM:",
    await page.locator("body").ariaSnapshot(),
    "writes:",
    JSON.stringify(writes.slice(start)),
  );
  expect.soft(writes.slice(start)).toHaveLength(0);
  await expect.soft(f.dialog).toBeVisible();
  if (await f.dialog.isVisible()) await cancel(f);
}
async function capture(page: Page, f: Form, writes: Writes, item?: AssetType) {
  const start = writes.length;
  console.log("FINAL FORM:", await f.dialog.ariaSnapshot());
  await expect(f.save).toBeEnabled();
  await f.save.click();
  await expect
    .poll(() => writes.length, { timeout: 8000 })
    .toBeGreaterThan(start);
  const captured = writes.slice(start);
  console.log(
    "CAPTURED CLASSIFICATION WRITES:",
    JSON.stringify(captured, null, 2),
  );
  await test.info().attach("classification-writes", {
    body: JSON.stringify(captured, null, 2),
    contentType: "application/json",
  });
  const endpoint = typePath + (item ? `/${item.id}` : "");
  const write = captured.find(
    (w) =>
      w.origin === new URL(page.url()).origin &&
      w.endpoint === endpoint &&
      (item ? ["PATCH", "PUT"].includes(w.method) : w.method === "POST"),
  );
  expect(write, `Expected intercepted write to ${endpoint}`).toBeDefined();
  if (!write) throw new Error("Expected classification write missing");
  return write;
}
async function creation(
  page: Page,
  writes: Writes,
  pallet: boolean,
  weight: number | null,
) {
  const f = await create(page);
  const expected = { name: uniqueName(), weightLbs: weight, isPallet: pallet };
  await fill(page, f, expected);
  const w = await capture(page, f, writes);
  expect.soft(w.payload).toEqual(
    expect.objectContaining({
      name: expected.name,
      isPallet: pallet,
      active: true,
    }),
  );
  const payload = w.payload as Record<string, unknown>;
  if (weight === null) {
    // Optional weight can be omitted or explicitly null.
    expect.soft(payload.weightLbs == null).toBe(true);
  } else {
    expect.soft(payload.weightLbs).toBe(weight);
  }
}
async function productSearch(page: Page, products: Product[], query: string) {
  const q = query.toLowerCase();
  await main(page).getByRole("searchbox").fill(query);
  const expected = products.filter((p) =>
    [p.name, p.skuCode, p.bottlingSkuCode, p.assetType?.name].some((v) =>
      v?.toLowerCase().includes(q),
    ),
  );
  await compareRows(productRows(page), expected.map(productCells));
}

test("Admin - AC-01 - Screen and tabs", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  await openProducts(page);
  await expect(main(page).getByRole("tab")).toHaveText(["Type", "Product"]);
  await expect(main(page).getByRole("searchbox")).toBeVisible();
  await main(page).getByRole("tab", { name: "Type", exact: true }).click();
  await expect(
    main(page).getByRole("tab", { name: "Type", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(
    main(page).getByRole("button", { name: "Add Type", exact: true }),
  ).toBeVisible();
  expect(writes).toHaveLength(0);
});
test("Admin - AC-02 - Type API and table", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  await validateTypes(page, await openTypes(page));
  expect(writes).toHaveLength(0);
});
test("Admin - AC-03 - Type search and reset", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const data = await openTypes(page);
  const item = uniqueType(data);
  const search = main(page).getByRole("searchbox");
  await search.fill(item.name);
  await compareRows(
    typeRows(page),
    data.items
      .filter((i) => i.name.toLowerCase().includes(item.name.toLowerCase()))
      .map(typeCells),
  );
  await search.fill(`NO-AC-${Date.now()}`);
  await expect(typeRows(page)).toHaveCount(0);
  await search.clear();
  await validateTypes(page, data);
  expect(writes).toHaveLength(0);
});
test("Admin - AC-04 - Create form defaults and cancel", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  await openTypes(page);
  let f = await create(page);
  await expect(f.weight).toHaveAttribute("type", "number");
  await expect(f.weight).toHaveAttribute("min", "0");
  await expect(f.active).toHaveCount(0);
  await f.pallet.click();
  await expect(page.getByRole("option").filter({ visible: true })).toHaveText([
    "No",
    "Yes",
  ]);
  await page
    .getByRole("option", { name: "Yes", exact: true })
    .filter({ visible: true })
    .click();
  await assertPallet(f, true);
  await f.name.fill(uniqueName());
  await f.weight.fill("220");
  await cancel(f);
  f = await create(page);
  await f.dialog.getByRole("button", { name: "Close", exact: true }).click();
  await expect(f.dialog).toBeHidden();
  expect(writes).toHaveLength(0);
});
test("Admin - AC-05 - Mandatory type name", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  await openTypes(page);
  for (const name of ["", "   "]) {
    const f = await create(page);
    await f.name.fill(name);
    await f.weight.fill("100");
    await reject(page, f, writes);
  }
});
test("Admin - AC-06 - Negative weight validation", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  await openTypes(page);
  const f = await create(page);
  await f.name.fill(uniqueName());
  await f.weight.fill("-1");
  const validity = await f.weight.evaluate((el) => ({
    valid: (el as HTMLInputElement).validity.valid,
    rangeUnderflow: (el as HTMLInputElement).validity.rangeUnderflow,
  }));
  console.log("NEGATIVE WEIGHT VALIDITY:", validity);
  await reject(page, f, writes);
});
test("Admin - AC-07 - Cylinder type creation payload", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  for (const weight of [145, 0, null]) {
    await openTypes(page);
    await creation(page, writes, false, weight);
  }
});
test("Admin - AC-08 - Pallet type creation payload", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  await openTypes(page);
  await creation(page, writes, true, 220);
});
test("Admin - AC-09 - Existing type edit and reset", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const data = await openTypes(page);
  for (const pallet of [false, true]) {
    const item = data.items.find(
      (i) =>
        i.isPallet === pallet &&
        data.items.filter((j) => j.name === i.name).length === 1,
    );
    if (!item) throw new Error(`No uniquely named type for isPallet=${pallet}`);
    let f = await edit(page, item);
    await fill(page, f, {
      name: uniqueName(),
      weightLbs: 100,
      isPallet: !pallet,
    });
    await f.active.setChecked(!item.active);
    await cancel(f);
    f = await edit(page, item);
    await cancel(f);
  }
  await validateTypes(page, data);
  expect(writes).toHaveLength(0);
});
test("Admin - AC-10 - Type update and active status payload", async ({
  page,
}) => {
  const writes = await protectAssetEditRequests(page);
  const item = uniqueType(await openTypes(page));
  const f = await edit(page, item);
  const expected = {
    name: uniqueName(),
    weightLbs: 150,
    isPallet: item.isPallet,
    active: !item.active,
  };
  await fill(page, f, expected);
  await f.active.setChecked(expected.active);
  const w = await capture(page, f, writes, item);
  expect(w.payload).toEqual(expect.objectContaining(expected));
});
test("Admin - AC-11 - Product API and table", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const { data } = await openProducts(page);
  await validateProducts(page, data);
  expect(writes).toHaveLength(0);
});
test("Admin - AC-12 - Product search and reset", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const { data } = await openProducts(page);
  expect(
    data.pagination.total,
    "Search test requires all baseline products on one page",
  ).toBe(data.products.length);
  const item = data.products[0];
  if (!item) throw new Error("No product available");
  await productSearch(page, data.products, item.name);
  await productSearch(page, data.products, item.skuCode);
  if (item.assetType)
    await productSearch(page, data.products, item.assetType.name);
  await productSearch(page, data.products, `NO-AC-${Date.now()}`);
  await main(page).getByRole("searchbox").clear();
  await validateProducts(page, data);
  expect(writes).toHaveLength(0);
});
test("Admin - AC-13 - Product filter by asset type", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const { data } = await openProducts(page);
  expect(
    data.pagination.total,
    "Filter test requires all baseline products on one page",
  ).toBe(data.products.length);
  const item = data.products.find((p) => p.assetType !== null);
  if (!item?.assetType) throw new Error("No mapped product available");
  const combo = main(page)
    .getByRole("combobox")
    .filter({ hasText: /^All Types\s*▼?$/ });
  await expect(combo).toHaveCount(1);
  await combo.click();
  console.log(
    "PRODUCT FILTER OPTIONS:",
    await page.getByRole("option").filter({ visible: true }).allTextContents(),
  );
  await page
    .getByRole("option", { name: item.assetType.name, exact: true })
    .filter({ visible: true })
    .click();
  await compareRows(
    productRows(page),
    data.products
      .filter((p) => p.assetTypeId === item.assetTypeId)
      .map(productCells),
  );
  const selected = main(page)
    .getByRole("combobox")
    .filter({
      has: page
        .locator('[data-slot="select-value"]')
        .filter({ hasText: item.assetType.name }),
    });
  await selected.click();
  await page
    .getByRole("option", { name: "All Types", exact: true })
    .filter({ visible: true })
    .click();
  await validateProducts(page, data);
  expect(writes).toHaveLength(0);
});
test("Admin - AC-14 - Product mapping dialog and cancel", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const { data } = await openProducts(page);
  const item = data.products.find(
    (p) => data.products.filter((j) => j.skuCode === p.skuCode).length === 1,
  );
  if (!item) throw new Error("No uniquely identifiable product");
  const row = productRows(page).filter({
    has: page.getByRole("cell", { name: item.skuCode, exact: true }),
  });
  await expect(row).toHaveCount(1);
  const before = await row.ariaSnapshot();
  await row
    .locator("button:has(svg.lucide-link-2), button:has(svg.lucide-link2)")
    .click();
  const dialog = page.getByRole("dialog").filter({ visible: true });
  console.log(
    "PRODUCT MAPPING PAGE:",
    await page.locator("body").ariaSnapshot(),
  );
  await expect(dialog).toHaveCount(1);
  await expect(dialog).toBeVisible();
  console.log("PRODUCT MAPPING FORM:", await dialog.ariaSnapshot());
  const combos = dialog.getByRole("combobox");
  for (const combo of await combos.all()) {
    if (!(await combo.isEnabled())) continue;
    await combo.click();
    console.log(
      "MAPPING OPTIONS:",
      await page
        .getByRole("option")
        .filter({ visible: true })
        .allTextContents(),
    );
    await page.keyboard.press("Escape");
    await expect(dialog).toBeVisible();
  }
  const cancelButton = dialog.getByRole("button", {
    name: "Cancel",
    exact: true,
  });
  const closeButton = dialog.getByRole("button", {
    name: "Close",
    exact: true,
  });
  if ((await cancelButton.count()) === 1) await cancelButton.click();
  else if ((await closeButton.count()) === 1) await closeButton.click();
  else await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect.poll(() => row.ariaSnapshot()).toBe(before);
  expect(writes).toHaveLength(0);
});
