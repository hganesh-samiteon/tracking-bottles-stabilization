import { expect, type Page } from "@playwright/test";
import { openAssetList, applyAssetFilters, type Asset } from "./asset-list-filter.helper";
import { getAssetRow } from "./asset-edit.helper";

export type BarcodeKind = "Cylinders" | "Pallets";

export const kinds = ["Cylinders", "Pallets"] as const;

// ==========================================
// REUSABLE BARCODE FUNCTIONS
// ==========================================

export async function openBarcodeDialog(page: Page, asset: Asset) {
  const row = getAssetRow(page, asset.serialNumber);

  await expect(row).toHaveCount(1);
  await expect(row).toBeVisible();

  const originalRowSnapshot = await row.ariaSnapshot();

  const originalCells = await row.getByRole("cell").allTextContents();

  const barcodeButton = row.locator("button:has(svg.lucide-barcode)");

  await expect(barcodeButton).toHaveCount(1);
  await expect(barcodeButton).toBeEnabled();

  await barcodeButton.click();

  const title = asset.isPallet ? "Edit Pallet Barcode" : "Edit Barcode";

  const dialog = page.getByRole("dialog", {
    name: title,
    exact: true,
  });

  await expect(dialog).toBeVisible();

  return {
    asset,
    row,
    originalRowSnapshot,
    originalCells,
    dialog,
    title,

    barcode: dialog.locator('input[maxlength="15"]'),

    reason: dialog.getByPlaceholder(
      "e.g. Damaged label replaced during annual inspection",
    ),

    saveButton: dialog.getByRole("button", {
      name: "Save",
      exact: true,
    }),

    cancelButton: dialog.getByRole("button", {
      name: "Cancel",
      exact: true,
    }),

    closeButton: dialog.getByRole("button", {
      name: "Close",
      exact: true,
    }),
  };
}

export async function openAssetBarcode(page: Page, kind: BarcodeKind) {
  await openAssetList(page);

  const result = await applyAssetFilters(page, {
    kind,
  });

  const asset = result.response.data.assets.find(
    (item) =>
      item.isPallet === (kind === "Pallets") &&
      Boolean(item.barcode) &&
      item.isActive,
  );

  if (!asset) {
    throw new Error(`No suitable active ${kind} asset found`);
  }

  console.log("\n========== SELECTED ASSET ==========");

  console.log({
    id: asset.id,
    serialNumber: asset.serialNumber,
    barcode: asset.barcode,
    isPallet: asset.isPallet,
  });

  return openBarcodeDialog(page, asset);
}

export function generateBarcode() {
  return `BC${Date.now()}`;
}