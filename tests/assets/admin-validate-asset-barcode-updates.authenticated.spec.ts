import { test, expect } from "@playwright/test";
import { protectAssetEditRequests } from "../../helpers/asset-edit.helper";
import { openBarcodeDialog, openAssetBarcode, generateBarcode, kinds } from "../../helpers/asset-barcode.helper";

test.use({ serviceWorkers: "block" });
test.describe.configure({ timeout: 90000 });

// ==========================================
// AL-BC-05
// Barcode update request validation
// ==========================================

/**
 * Test ID: AL-BC-05
 * Role: Admin
 * Module: Assets
 * Objective: verify barcode update API payload.
 * Steps: Attempt the barcode update or cancel it, then inspect intercepted payloads and restored values.
 * Expected Result: Assertions confirm the stated behavior without persisting an application mutation.
 * Data Safety: Barcode updates are intercepted; no changes are persisted.
 * Known Defect: None identified.
 */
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

/**
 * Test ID: AL-BC-06
 * Role: Admin
 * Module: Assets
 * Objective: verify barcode cancel and reset.
 * Steps: Attempt the barcode update or cancel it, then inspect intercepted payloads and restored values.
 * Expected Result: Assertions confirm the stated behavior without persisting an application mutation.
 * Data Safety: Barcode updates are intercepted; no changes are persisted.
 * Known Defect: None identified.
 */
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
