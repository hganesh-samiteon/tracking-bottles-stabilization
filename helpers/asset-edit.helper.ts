import { expect, type Page, type Locator } from "@playwright/test";

import {
  openAssetList,
  applyAssetFilters,
  type Asset,
} from "./asset-list-filter.helper";

export type EditKind = "cylinder" | "pallet";

type ReferenceValue = {
  id: number;
  name: string;
  code?: string;
};

export type EditableAsset = Asset & {
  branchId: number;
  manufacturerId: number;
  manufacturer: ReferenceValue | null;
  capacityId: number | null;
  capacity: ReferenceValue | null;
  valveId: number | null;
  valve: ReferenceValue | null;
  productId: number | null;

  ownership: {
    type: string;
    customerId: number | null;
    customerName: string | null;
  };

  description: string | null;
  mfgDate: string | null;
  lastTestDate: string | null;
  retestDate: string | null;
};

export type CapturedWrite = {
  method: string;
  origin: string;
  endpoint: string;
  payload: unknown;
};

// Block and capture every non-read request.
export async function protectAssetEditRequests(page: Page) {
  const writes: CapturedWrite[] = [];

  await page.context().route("**/*", async (route) => {
    const request = route.request();

    if (["GET", "HEAD", "OPTIONS"].includes(request.method())) {
      await route.continue();
      return;
    }

    const url = new URL(request.url());

    let payload: unknown = null;

    try {
      payload = request.postDataJSON();
    } catch {
      payload = request.postData();
    }

    writes.push({
      method: request.method(),
      origin: url.origin,
      endpoint: url.pathname,
      payload,
    });

    console.log("Blocked write:", request.method(), url.pathname);

    await route.abort("blockedbyclient");
  });

  return writes;
}

// Convert an ISO date into the displayed format.
export function formatAssetDate(value: string | null): string {
  if (!value) {
    return "";
  }

  const [year, month, day] = value.slice(0, 10).split("-");

  return `${month}/${day}/${year}`;
}

// Locate the exact Asset List row.
export function getAssetRow(page: Page, serialNumber: string) {
  return page
    .getByRole("main")
    .getByRole("table")
    .getByRole("row")
    .filter({
      has: page.getByRole("cell", {
        name: serialNumber,
        exact: true,
      }),
    });
}

// Open the edit dialog for an existing asset.
export async function openEditDialog(page: Page, asset: EditableAsset) {
  const row = getAssetRow(page, asset.serialNumber);

  await expect(row).toHaveCount(1);
  await expect(row).toBeVisible();

  const editButton = row.locator("button:has(svg.lucide-pencil)");

  await expect(editButton).toHaveCount(1);
  await expect(editButton).toBeEnabled();

  const originalRowSnapshot = await row.ariaSnapshot();
  const originalRowCells = await row.getByRole("cell").allTextContents();

  await editButton.click();

  const dialog = page.getByRole("dialog", {
    name: asset.isPallet ? "Edit Pallet" : "Edit Cylinder",
    exact: true,
  });

  await expect(dialog).toBeVisible();

  const form = getEditForm(dialog);

  await expect(form.serialNumber).toHaveValue(asset.serialNumber);

  await expect(form.barcode).toHaveValue(asset.barcode);

  return {
    row,
    dialog,
    originalRowSnapshot,
    originalRowCells,
    ...form,
  };
}

// Find an existing active Company-owned asset.
export async function openAssetForEditing(page: Page, kind: EditKind) {
  await openAssetList(page);

  const result = await applyAssetFilters(page, {
    kind: kind === "pallet" ? "Pallets" : "Cylinders",
  });

  const assets = result.response.data.assets as EditableAsset[];

  const asset = assets.find(
    (item) =>
      item.isPallet === (kind === "pallet") &&
      item.isActive &&
      item.ownership?.type === "COMPANY" &&
      Boolean(item.branch) &&
      Boolean(item.manufacturer) &&
      (kind === "pallet" ||
        (Boolean(item.capacity) &&
          Boolean(item.valve) &&
          Boolean(item.productCode) &&
          Boolean(item.mfgDate) &&
          Boolean(item.lastTestDate) &&
          Boolean(item.retestDate))),
  );

  if (!asset) {
    throw new Error(`No suitable active ${kind} test asset available`);
  }

  console.log("\n========== SELECTED ASSET ==========");

  console.log({
    id: asset.id,
    serialNumber: asset.serialNumber,
    barcode: asset.barcode,
    isPallet: asset.isPallet,
  });

  return {
    asset,
    ...(await openEditDialog(page, asset)),
  };
}

// Accessible textboxes exclude hidden select inputs.
export function getEditForm(dialog: Locator) {
  const textboxes = dialog.getByRole("textbox");

  const serialReasonLabel = dialog.getByText("Serial Number Change Reason", {
    exact: false,
  });

  return {
    textboxes,

    serialNumber: textboxes.nth(0),

    // Use this initial locator only before changing the serial number.
    barcode: textboxes.nth(1),

    serialNumberChangeReason: textboxes.nth(1),

    barcodeAfterSerialChange: textboxes.nth(2),

    barcodeChangeReasonAfterSerialChange: textboxes.nth(3),

    serialReasonLabel,

    // Ownership is consistently read-only.
    ownership: dialog.locator("input[readonly]:visible"),

    description: textboxes.last(),

    dropdowns: dialog.getByRole("combobox"),

    dates: dialog.getByPlaceholder("MM/DD/YYYY", { exact: true }),

    saveButton: dialog.getByRole("button", {
      name: "Save Changes",
      exact: true,
    }),

    cancelButton: dialog.getByRole("button", {
      name: "Cancel",
      exact: true,
    }),
  };
}

// Read only the selected value span.
// This excludes the decorative dropdown arrow.
export function selectedDropdownValue(dropdown: Locator) {
  return dropdown.locator('[data-slot="select-value"]');
}

export async function assertDropdownValue(dropdown: Locator, value: string) {
  await expect(selectedDropdownValue(dropdown)).toHaveText(value);
}

// Inspect available options without changing the selection.
export async function inspectEditOptions(page: Page, dropdown: Locator) {
  await expect(dropdown).toBeEnabled();

  await dropdown.click();

  const options = page.getByRole("option").filter({ visible: true });

  await expect.poll(() => options.count()).toBeGreaterThan(0);

  const values = (await options.allTextContents()).map((value) => value.trim());

  await page.keyboard.press("Escape");

  return values;
}

// Change a dropdown to another valid option.
export async function selectEditOption(
  page: Page,
  dropdown: Locator,
  value: string,
) {
  await dropdown.click();

  const option = page
    .getByRole("option", {
      name: value,
      exact: true,
    })
    .filter({ visible: true });

  await expect(option).toHaveCount(1);

  await option.click();

  await assertDropdownValue(dropdown, value);
}

// Capture values for cancellation/reset testing.
export async function snapshotEditForm(dialog: Locator) {
  return {
    textboxes: await dialog
      .getByRole("textbox")
      .evaluateAll((elements) =>
        elements.map(
          (element) =>
            (element as HTMLInputElement | HTMLTextAreaElement).value,
        ),
      ),

    dropdowns: await dialog
      .getByRole("combobox")
      .locator('[data-slot="select-value"]')
      .allTextContents(),
  };
}

// Click Save Changes and capture the attempted update.
export async function captureAssetUpdate(
  saveButton: Locator,
  writes: CapturedWrite[],
  assetId: number,
) {
  const initialCount = writes.length;

  await expect(saveButton).toBeEnabled();

  await saveButton.click();

  try {
    await expect
      .poll(
        () =>
          writes
            .slice(initialCount)
            .some(
              (write) =>
                write.origin === "https://bighorn-bottling.vercel.app" &&
                write.endpoint === `/api/proxy/assets/${assetId}` &&
                write.method === "PATCH",
            ),
        { timeout: 8000 },
      )
      .toBe(true);
  } catch (error) {
    const page = saveButton.page();

    console.log("\n========== NO UPDATE REQUEST GENERATED ==========");

    console.log(await page.locator("body").ariaSnapshot());

    console.log("Captured writes:", JSON.stringify(writes, null, 2));

    throw error;
  }

  const newWrites = writes.slice(initialCount);

  console.log("\n========== UPDATE REQUESTS ==========");

  console.log(JSON.stringify(newWrites, null, 2));

  const update = newWrites.find(
    (write) =>
      write.origin === "https://bighorn-bottling.vercel.app" &&
      write.endpoint === `/api/proxy/assets/${assetId}` &&
      write.method === "PATCH",
  );

  expect(update, "Expected an intercepted asset update request").toBeDefined();

  if (!update) {
    throw new Error("Asset update request not found");
  }

  // Verify the request targets the expected asset.
  const payload = update.payload as Record<string, unknown> | null;

  expect(
    update.endpoint.endsWith(`/${assetId}`) ||
      String(payload?.id) === String(assetId) ||
      String(payload?.assetId) === String(assetId),
    "Update must target the selected asset",
  ).toBe(true);

  return update;
}

// Validate that an invalid form does not submit.
export async function expectNoAssetUpdate(
  page: Page,
  dialog: Locator,
  saveButton: Locator,
  writes: CapturedWrite[],
) {
  const initialCount = writes.length;

  if (await saveButton.isEnabled()) {
    await saveButton.click();
  }

  // Bounded observation window for invalid submissions.
  // This is not a normal navigation synchronization wait.
  await page.waitForTimeout(1500);

  console.log("\n========== VALIDATION STATE ==========");

  console.log(await dialog.ariaSnapshot());

  console.log("Captured writes:", JSON.stringify(writes, null, 2));

  await expect(dialog).toBeVisible();

  expect(writes).toHaveLength(initialCount);
}
