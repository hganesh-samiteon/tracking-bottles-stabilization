import { expect, type Page, type Locator, type Response } from "@playwright/test";
import { openAssetList } from "./asset-list-filter.helper";
import { protectAssetEditRequests } from "./asset-edit.helper";

export { protectAssetEditRequests };

export type AssetType = {
  id: number;
  name: string;
  code: string;
  weightLbs: number | null;
  isPallet: boolean;
  active: boolean;
};
export type Product = {
  id: number;
  name: string;
  skuCode: string;
  bottlingSkuCode: string | null;
  category: { name: string } | null;
  assetType: { id: number; name: string } | null;
  assetTypeId: number | null;
};
export type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};
export type TypeData = { items: AssetType[]; pagination: Pagination };
export type ProductData = { products: Product[]; pagination: Pagination };
export type Writes = Awaited<ReturnType<typeof protectAssetEditRequests>>;
export const typePath = "/api/proxy/asset-types";
export const productPath = "/api/proxy/products";
export const main = (page: Page) => page.getByRole("main");
export const typeRows = (page: Page) =>
  main(page)
    .getByRole("table")
    .locator("tbody tr")
    .filter({ has: page.locator("button:has(svg.lucide-pencil-line)") });
export const productRows = (page: Page) =>
  main(page)
    .getByRole("table")
    .locator("tbody tr")
    .filter({
      has: page.locator(
        "button:has(svg.lucide-link-2), button:has(svg.lucide-link2)",
      ),
    });
export const typeHeaders = [
  "Type",
  "Weight (lbs)",
  "Type Pallet",
  "Status",
  "Actions",
];
export const productHeaders = [
  "Product",
  "SKU Code",
  "Bottling SKU",
  "Category",
  "Type",
  "Actions",
];
export const uniqueName = () => `AUTO-AC-${Date.now()}`;

export function matches(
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
export async function read<T>(response: Response, key: string): Promise<T> {
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.success).toBe(true);
  expect(Array.isArray(body.data[key])).toBe(true);
  return body.data as T;
}
export async function openTypes(page: Page) {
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
export async function openProducts(page: Page) {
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
export async function compareRows(rows: Locator, expected: string[][]) {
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
export const typeCells = (i: AssetType) => [
  i.name,
  i.weightLbs == null ? "—" : String(i.weightLbs),
  i.isPallet ? "Yes" : "No",
  i.active ? "Active" : "Inactive",
  "",
];
export const productCells = (i: Product) => [
  i.name,
  i.skuCode,
  i.bottlingSkuCode ?? "—",
  i.category?.name ?? "—",
  i.assetType?.name ?? "—",
  "",
];
export async function validateTypes(page: Page, data: TypeData) {
  await expect(main(page).getByRole("columnheader")).toHaveText(typeHeaders);
  await compareRows(typeRows(page), data.items.map(typeCells));
  expect(new Set(data.items.map((i) => i.id)).size).toBe(data.items.length);
}
export async function validateProducts(page: Page, data: ProductData) {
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
export function uniqueType(data: TypeData) {
  const item = data.items.find(
    (i) => data.items.filter((j) => j.name === i.name).length === 1,
  );
  if (!item) throw new Error("No uniquely named asset type available");
  return item;
}
export async function typeForm(page: Page, edit = false) {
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
export type Form = Awaited<ReturnType<typeof typeForm>>;
export async function assertPallet(f: Form, pallet: boolean) {
  await expect(f.pallet.locator('[data-slot="select-value"]')).toHaveText(
    pallet ? "Yes" : "No",
  );
}
export async function selectPallet(page: Page, f: Form, pallet: boolean) {
  await f.pallet.click();
  await page
    .getByRole("option", { name: pallet ? "Yes" : "No", exact: true })
    .filter({ visible: true })
    .click();
  await assertPallet(f, pallet);
}
export async function create(page: Page) {
  await main(page)
    .getByRole("button", { name: "Add Type", exact: true })
    .click();
  const f = await typeForm(page);
  await expect(f.name).toHaveValue("");
  await expect(f.weight).toHaveValue("");
  await assertPallet(f, false);
  return f;
}
export async function edit(page: Page, item: AssetType) {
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
export async function cancel(f: Form) {
  await f.cancel.click();
  await expect(f.dialog).toBeHidden();
}
export async function fill(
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
export async function reject(page: Page, f: Form, writes: Writes) {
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
export async function capture(page: Page, f: Form, writes: Writes, item?: AssetType) {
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
export async function creation(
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
export async function productSearch(page: Page, products: Product[], query: string) {
  const q = query.toLowerCase();
  await main(page).getByRole("searchbox").fill(query);
  const expected = products.filter((p) =>
    [p.name, p.skuCode, p.bottlingSkuCode, p.assetType?.name].some((v) =>
      v?.toLowerCase().includes(q),
    ),
  );
  await compareRows(productRows(page), expected.map(productCells));
}

/**
 * Test ID: AC-01
 * Role: Admin
 * Module: Asset Classification
 * Objective: Verify the behavior described by this test title and its source assertions.
 * Steps: Execute the actions in the test body and validate UI/API/application behavior implemented there.
 * Expected Result: The test assertions pass and the observed behavior matches the declared scenario.
 * Data Safety: Authentication state and credentials; no credentials in source
 * Known Defect: Reference only where explicitly identified in the test or defect documentation.
 */
