import { test, expect } from "@playwright/test";
import { protectAssetEditRequests, openAssetForEditing, selectEditOption, captureAssetUpdate, type EditKind } from "../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });
test.describe.configure({ timeout: 60000 });

// ==========================================
// AL-ED-13 / AL-ED-14
// Update request interception
// ==========================================

const updateScenarios: {
  id: string;
  kind: EditKind;
}[] = [
  { id: "AL-ED-13", kind: "cylinder" },
  { id: "AL-ED-14", kind: "pallet" },
];

for (const scenario of updateScenarios) {
  /**
   * Test ID: AL-ED-13, AL-ED-14
   * Role: Admin
   * Module: Assets
   * Objective: Submit the edited form through the request interceptor and assert the captured payload without persisting it.
   * Steps: Submit the edited form through the request interceptor and assert the captured payload without persisting it.
   * Expected Result: Assertions confirm the stated behavior without persisting an application mutation.
   * Data Safety: Asset updates are intercepted; no changes are persisted.
   * Known Defect: ASSET-BUG-005 applies to AL-ED-13 only in this group.
   */
  test(`Admin - ${scenario.id} - Verify ${scenario.kind} update payload`, async ({
    page,
  }) => {
    const writes = await protectAssetEditRequests(page);

    const form = await openAssetForEditing(page, scenario.kind);

    const description = `Automation edit ${scenario.id}-${Date.now()}`;

    await form.description.fill(description);

    await expect(form.description).toHaveValue(description);

    const update = await captureAssetUpdate(
      form.saveButton,
      writes,
      form.asset.id,
    );

    console.log("\n========== CAPTURED UPDATE PAYLOAD ==========");

    console.log(JSON.stringify(update, null, 2));

    await test.info().attach(`${scenario.id}-update-payload`, {
      body: JSON.stringify(
        {
          originalAsset: form.asset,
          expectedDescription: description,
          update,
          writes,
        },
        null,
        2,
      ),
      contentType: "application/json",
    });

    expect(update.payload).toEqual(
      expect.objectContaining({
        description,
      }),
    );

    // Check unchanged identifiers if included.
    // Supports both full and partial updates.
    const payload = update.payload as Record<string, unknown>;

    if ("serialNumber" in payload) {
      expect(payload.serialNumber).toBe(form.asset.serialNumber);
    }

    if ("barcode" in payload) {
      expect(payload.barcode).toBe(form.asset.barcode);
    }

    if ("isPallet" in payload) {
      expect(payload.isPallet).toBe(form.asset.isPallet);
    }

    console.log("Update intercepted and blocked successfully.");
  });
}

// ==========================================
// AL-ED-15
// Verify modified fields in update payload
// ==========================================

/**
 * Test ID: AL-ED-15
 * Role: Admin
 * Module: Assets
 * Objective: verify modified Cylinder update fields.
 * Steps: Submit the edited form through the request interceptor and assert the captured payload without persisting it.
 * Expected Result: Assertions confirm the stated behavior without persisting an application mutation.
 * Data Safety: Asset updates are intercepted; no changes are persisted.
 * Known Defect: ASSET-BUG-005.
 */
test("Admin - AL-ED-15 - Verify modified Cylinder update fields", async ({
  page,
}) => {
  const writes = await protectAssetEditRequests(page);

  const form = await openAssetForEditing(page, "cylinder");

  const timestamp = Date.now();

  const serialNumber = `AUTO-EDIT-${timestamp}`;

  const barcode = `ED${timestamp}`;

  const description = `Automation modified Cylinder ${timestamp}`;
  const serialChangeReason = "Automation serial number correction";
  const barcodeChangeReason = "Automation barcode correction";

  await form.serialNumber.fill(serialNumber);
  await expect(form.serialReasonLabel).toBeVisible();
  await expect(form.textboxes).toHaveCount(8);
  await form.serialNumberChangeReason.fill(serialChangeReason);

  await expect(form.barcodeAfterSerialChange).toHaveValue(form.asset.barcode);
  await form.barcodeAfterSerialChange.fill(barcode);
  await expect(
    form.dialog.getByText("Barcode Change Reason", { exact: false }),
  ).toBeVisible();
  await expect(form.textboxes).toHaveCount(9);
  await form.barcodeChangeReasonAfterSerialChange.fill(barcodeChangeReason);
  await form.description.fill(description);

  const expectedFillStatus =
    form.asset.fillStatus === "FULL" ? "Empty" : "Full";
  await selectEditOption(page, form.dropdowns.nth(6), expectedFillStatus);

  await expect(form.serialNumber).toHaveValue(serialNumber);
  await expect(form.serialNumberChangeReason).toHaveValue(serialChangeReason);
  await expect(form.barcodeAfterSerialChange).toHaveValue(barcode);
  await expect(form.barcodeChangeReasonAfterSerialChange).toHaveValue(
    barcodeChangeReason,
  );
  await expect(form.description).toHaveValue(description);
  console.log("\n========== FINAL MODIFIED FORM ==========");
  console.log(await form.dialog.ariaSnapshot());

  const update = await captureAssetUpdate(
    form.saveButton,
    writes,
    form.asset.id,
  );

  await test.info().attach("AL-ED-15-modified-payload", {
    body: JSON.stringify(update, null, 2),
    contentType: "application/json",
  });

  expect(update.method).toBe("PATCH");
  expect(update.endpoint).toBe(`/api/proxy/assets/${form.asset.id}`);
  expect.soft(update.payload).toEqual(
    expect.objectContaining({
      serialNumber,
      serialNumberChangeReason: serialChangeReason,
      barcode,
      barcodeChangeReason,
      fillStatus: expectedFillStatus.toUpperCase(),
    }),
  );
  expect
    .soft(update.payload, "Modified Cylinder description must be submitted")
    .toEqual(expect.objectContaining({ description }));
  console.log("Update request intercepted and blocked.");
});
