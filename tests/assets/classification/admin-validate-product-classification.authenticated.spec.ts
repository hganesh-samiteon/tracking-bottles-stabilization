import { test, expect} from "@playwright/test";
import { compareRows, main, openProducts, productCells, productRows, productSearch, protectAssetEditRequests, validateProducts } from "../../../helpers/asset-classification.helper";

test.use({ serviceWorkers: "block" });
test.describe.configure({ timeout: 120000 });

/**
 * Test ID: AC-11
 * Role: Admin
 * Module: Asset Classification
 * Objective: Verify the Product API and table consistency.
 * Steps: Open the Product tab and compare the API product records with table rows.
 * Expected Result: Product API data and table rows match.
 * Data Safety: Read-only; network writes are blocked.
 * Known Defect: None identified
 */
test("Admin - AC-11 - Product API and table", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const { data } = await openProducts(page);
  await validateProducts(page, data);
  expect(writes).toHaveLength(0);
});

/**
 * Test ID: AC-12
 * Role: Admin
 * Module: Asset Classification
 * Objective: Verify Product search and reset behavior.
 * Steps: Search for product names/SKU values, then reset the search.
 * Expected Result: Search results match and resetting restores the baseline list.
 * Data Safety: Read-only; network writes are blocked.
 * Known Defect: None identified
 */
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

/**
 * Test ID: AC-13
 * Role: Admin
 * Module: Asset Classification
 * Objective: Verify Product filtering by Asset Type.
 * Steps: Select an Asset Type filter and compare the resulting Product rows.
 * Expected Result: Only products mapped to the selected Asset Type are displayed.
 * Data Safety: Read-only; network writes are blocked.
 * Known Defect: None identified
 */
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

/**
 * Test ID: AC-14
 * Role: Admin
 * Module: Asset Classification
 * Objective: Verify the Product mapping dialog and cancellation behavior.
 * Steps: Open a Product mapping dialog, inspect its state and cancel.
 * Expected Result: The dialog opens and cancellation performs no mapping write.
 * Data Safety: Read-only/cancelled mutation.
 * Known Defect: None identified
 */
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
