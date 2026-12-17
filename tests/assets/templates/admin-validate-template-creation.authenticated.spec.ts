import { test, expect} from "@playwright/test";
import { cancel, capture, captureTemplateLookups, createForm, endpoint, fillCreate, openTemplates, protectAssetEditRequests, snapshotEditForm } from "../../../helpers/asset-template.helper";

test.use({ serviceWorkers: "block" });
test.describe.configure({ timeout: 90000 });

/**
 * Test ID: AT-10, AT-11
 * Role: Admin
 * Module: Asset Templates
 * Objective: Verify Cylinder and Pallet template creation forms and reset behavior.
 * Steps: Open each form, inspect fields and defaults, edit unsaved values and cancel/reopen the dialog.
 * Expected Result: AT-10 verifies the Cylinder form and AT-11 verifies the Pallet form; reopening restores the original state and no writes occur.
 * Data Safety: Read-only/cancelled mutation; no template is created.
 * Known Defect: None identified
 */
for (const [id, pallet] of [
  ["AT-10", false],
  ["AT-11", true],
] as const) {

/**
 * Test ID: Each scenario's original ID appears in its generated title and source data
 * Role: Admin
 * Module: Asset Templates
 * Objective: Exercise each generated case using its scenario data while preserving the original ID, role, inputs, and assertions.
 * Steps: Apply each scenario data record's role, identifier, description, and inputs to the shared test flow.
 * Expected Result: Each generated case satisfies the assertions for its declared scenario data; an intercepted request does not imply persistence.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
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

/**
 * Test ID: AT-12
 * Role: Admin
 * Module: Asset Templates
 * Objective: Verify mandatory template fields prevent submission.
 * Steps: Open Cylinder and Pallet creation forms and attempt mandatory-field submissions.
 * Expected Result: Submission is prevented and no template write is captured.
 * Data Safety: Intercepted mutation; no template is created.
 * Known Defect: None identified
 */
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

/**
 * Test ID: AT-13
 * Role: Admin
 * Module: Asset Templates
 * Objective: Verify template creation payload contracts.
 * Steps: Fill Cylinder and Pallet forms and capture blocked creation requests.
 * Expected Result: Captured payloads match each form configuration and no persistent write occurs.
 * Data Safety: Blocked mutation; no template is created.
 * Known Defect: None identified
 */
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

