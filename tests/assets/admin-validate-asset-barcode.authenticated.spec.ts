import { test, expect, type Page } from "@playwright/test";

import {
  openAssetList,
  applyAssetFilters,
  type Asset,
} from "../../helpers/asset-list-filter.helper";

import {
  getAssetRow,
  protectAssetEditRequests,
} from "../../helpers/asset-edit.helper";

test.use({
  serviceWorkers: "block",
});

test.describe.configure({
  timeout: 90000,
});

type BarcodeKind = "Cylinders" | "Pallets";

const kinds = ["Cylinders", "Pallets"] as const;

// ==========================================
// REUSABLE BARCODE FUNCTIONS
// ==========================================

async function openBarcodeDialog(page: Page, asset: Asset) {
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

async function openAssetBarcode(page: Page, kind: BarcodeKind) {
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

function generateBarcode() {
  return `BC${Date.now()}`;
}

// ==========================================
// AL-BC-01 / AL-BC-02
// Initial form and existing data
// ==========================================

const formScenarios = [
  { id: "AL-BC-01", kind: "Cylinders" },
  { id: "AL-BC-02", kind: "Pallets" },
] as const;

for (const scenario of formScenarios) {
  test(`Admin - ${scenario.id} - Verify ${scenario.kind} barcode form`, async ({
    page,
  }) => {
    const writes = await protectAssetEditRequests(page);

    const form = await openAssetBarcode(page, scenario.kind);

    await expect(
      form.dialog.getByRole("heading", {
        name: form.title,
        exact: true,
      }),
    ).toBeVisible();

    await expect(form.dialog.getByRole("textbox")).toHaveCount(2);

    await expect(form.barcode).toBeVisible();
    await expect(form.barcode).toBeEditable();

    await expect(form.barcode).toHaveValue(form.asset.barcode);

    // Verify API, table and dialog consistency.
    expect(form.originalCells[0].trim()).toBe(form.asset.serialNumber);

    expect(form.originalCells[1].trim()).toBe(form.asset.barcode);

    await expect(form.reason).toBeVisible();
    await expect(form.reason).toBeEditable();
    await expect(form.reason).toHaveValue("");

    const barcodeLabel = form.dialog.locator("label").filter({
      hasText: /^Barcode\s*\*$/,
    });

    const reasonLabel = form.dialog.locator("label").filter({
      hasText: /^Reason for Change\s*\*$/,
    });

    await expect(barcodeLabel).toHaveCount(1);
    await expect(barcodeLabel).toBeVisible();

    await expect(reasonLabel).toHaveCount(1);
    await expect(reasonLabel).toBeVisible();

    // Verify mandatory asterisks independently.
    await expect(barcodeLabel.locator("span")).toHaveText("*");
    await expect(reasonLabel.locator("span")).toHaveText("*");

    await expect(form.saveButton).toBeVisible();
    await expect(form.cancelButton).toBeEnabled();
    await expect(form.closeButton).toBeEnabled();

    await expect(form.barcode).toHaveAttribute("maxlength", "15");

    console.log(await form.dialog.ariaSnapshot());

    await form.cancelButton.click();

    await expect(form.dialog).toBeHidden();

    expect(writes).toHaveLength(0);

    console.log(`${scenario.id}: PASSED`);
  });
}

// ==========================================
// AL-BC-03
// Mandatory field validation
// ==========================================

test("Admin - AL-BC-03 - Validate mandatory barcode and reason", async ({
  page,
}) => {
  test.setTimeout(120000);

  const writes = await protectAssetEditRequests(page);

  const scenarios = [
    {
      name: "Empty barcode",
      barcode: "",
      reason: "Automation barcode validation",
    },
    {
      name: "Empty reason",
      barcode: generateBarcode(),
      reason: "",
    },
    {
      name: "Whitespace-only reason",
      barcode: generateBarcode(),
      reason: "   ",
    },
  ];

  for (const kind of kinds) {
    let form = await openAssetBarcode(page, kind);

    for (const scenario of scenarios) {
      console.log(`\n========== ${kind}: ${scenario.name} ==========`);

      await form.barcode.fill(scenario.barcode);
      await form.reason.fill(scenario.reason);

      await expect(form.barcode).toHaveValue(scenario.barcode);

      await expect(form.reason).toHaveValue(scenario.reason);

      const initialCount = writes.length;

      if (await form.saveButton.isEnabled()) {
        await form.saveButton.click();
      }

      // Bounded observation for invalid submissions.
      await page.waitForTimeout(1500);

      console.log(await page.locator("body").ariaSnapshot());

      const newWrites = writes.slice(initialCount);

      console.log("Unexpected writes:", JSON.stringify(newWrites, null, 2));

      expect
        .soft(newWrites, `${kind}: ${scenario.name} must not submit`)
        .toHaveLength(0);

      const dialogVisible = await form.dialog.isVisible();

      expect
        .soft(dialogVisible, "Invalid submission must keep the dialog open")
        .toBe(true);

      if (dialogVisible) {
        await form.cancelButton.click();
        await expect(form.dialog).toBeHidden();
      }

      // Reset before the next negative scenario.
      form = await openBarcodeDialog(page, form.asset);

      await expect(form.barcode).toHaveValue(form.asset.barcode);

      await expect(form.reason).toHaveValue("");
    }

    await form.cancelButton.click();

    await expect(form.dialog).toBeHidden();
  }
});

// ==========================================
// AL-BC-04
// Maximum barcode length
// ==========================================

test("Admin - AL-BC-04 - Validate barcode maximum length", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);

  const scenarios = [
    {
      name: "Below maximum",
      value: "12345678901234",
      expected: "12345678901234",
    },
    {
      name: "Exact maximum",
      value: "123456789012345",
      expected: "123456789012345",
    },
    {
      name: "Above maximum",
      value: "1234567890123456",
      expected: "123456789012345",
    },
    {
      name: "Extremely long barcode",
      value: "A".repeat(100),
      expected: "A".repeat(15),
    },
  ];

  for (const kind of kinds) {
    const form = await openAssetBarcode(page, kind);

    await expect(form.barcode).toHaveAttribute("maxlength", "15");

    for (const scenario of scenarios) {
      await form.barcode.fill(scenario.value);

      const actual = await form.barcode.inputValue();

      console.log({
        kind,
        scenario: scenario.name,
        submittedLength: scenario.value.length,
        actualLength: actual.length,
        actualValue: actual,
      });

      expect.soft(actual).toBe(scenario.expected);

      expect.soft(actual.length).toBeLessThanOrEqual(15);
    }

    await form.cancelButton.click();

    await expect(form.dialog).toBeHidden();
  }

  expect(writes).toHaveLength(0);
});

// ==========================================
// AL-BC-05
// Barcode update request validation
// ==========================================

test("Admin - AL-BC-05 - Verify barcode update API payload", async ({
  page,
}) => {
  const writes = await protectAssetEditRequests(page);

  for (const kind of kinds) {
    const form = await openAssetBarcode(page, kind);

    const barcode = generateBarcode();

    const reason = `Automation ${kind} barcode correction`;

    await form.barcode.fill(barcode);
    await form.reason.fill(reason);

    await expect(form.barcode).toHaveValue(barcode);
    await expect(form.reason).toHaveValue(reason);

    console.log("\n========== FINAL BARCODE FORM ==========");

    console.log(await form.dialog.ariaSnapshot());

    const initialCount = writes.length;

    await expect(form.saveButton).toBeEnabled();

    await form.saveButton.click();

    try {
      await expect
        .poll(() => writes.length, {
          timeout: 8000,
        })
        .toBeGreaterThan(initialCount);
    } catch (error) {
      console.log("No barcode update request generated");

      console.log(await page.locator("body").ariaSnapshot());

      throw error;
    }

    const newWrites = writes.slice(initialCount);

    console.log("\n========== BARCODE UPDATE REQUESTS ==========");

    console.log(JSON.stringify(newWrites, null, 2));

    await test.info().attach(`${kind.toLowerCase()}-barcode-update`, {
      body: JSON.stringify(
        {
          assetId: form.asset.id,
          expectedBarcode: barcode,
          expectedReason: reason,
          requests: newWrites,
        },
        null,
        2,
      ),
      contentType: "application/json",
    });

    const update = newWrites.find(
      (write) =>
        write.origin === new URL(page.url()).origin &&
        /\/assets(?:\/|$)/.test(write.endpoint) &&
        ["PATCH", "PUT", "POST"].includes(write.method),
    );

    expect
      .soft(update, `${kind}: expected asset barcode update request`)
      .toBeDefined();

    if (!update) {
      continue;
    }

    const payload = update.payload as Record<string, unknown> | null;

    expect
      .soft(
        update.endpoint.split("/").includes(String(form.asset.id)) ||
          String(payload?.assetId) === String(form.asset.id) ||
          String(payload?.id) === String(form.asset.id),
        "Update must target the selected asset",
      )
      .toBe(true);

    expect.soft(payload).toEqual(
      expect.objectContaining({
        barcode,
        barcodeChangeReason: reason,
      }),
    );

    if (payload && "serialNumber" in payload) {
      expect.soft(payload.serialNumber).toBe(form.asset.serialNumber);
    }

    console.log(`${kind}: barcode update intercepted and blocked`);
  }
});

// ==========================================
// AL-BC-06
// Cancel, Close and reopen
// ==========================================

test("Admin - AL-BC-06 - Verify barcode cancel and reset", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);

  for (const kind of kinds) {
    let form = await openAssetBarcode(page, kind);

    for (const action of ["Cancel", "Close"] as const) {
      const originalRow = form.originalRowSnapshot;

      const barcode = generateBarcode();

      await form.barcode.fill(barcode);

      await form.reason.fill("Unsaved automation barcode change");

      await expect(form.barcode).toHaveValue(barcode);

      await expect(form.reason).toHaveValue(
        "Unsaved automation barcode change",
      );

      if (action === "Cancel") {
        await form.cancelButton.click();
      } else {
        await form.closeButton.click();
      }

      await expect(form.dialog).toBeHidden();

      await expect(form.row).toBeVisible();

      await expect(form.row.getByRole("cell").nth(1)).toHaveText(
        form.asset.barcode,
      );

      expect(await form.row.ariaSnapshot()).toBe(originalRow);

      // Reopen without refreshing the application.
      form = await openBarcodeDialog(page, form.asset);

      await expect(form.barcode).toHaveValue(form.asset.barcode);

      await expect(form.reason).toHaveValue("");

      console.log(`${kind}: ${action} reset PASSED`);
    }

    await form.cancelButton.click();

    await expect(form.dialog).toBeHidden();
  }

  expect(writes).toHaveLength(0);
});
