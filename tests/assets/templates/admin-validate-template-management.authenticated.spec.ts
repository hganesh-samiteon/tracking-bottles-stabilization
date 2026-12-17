import { test, expect} from "@playwright/test";
import { cancel, capture, endpoint, firstTemplate, openEdit, openTemplates, protectAssetEditRequests, snapshotEditForm, templateRow } from "../../../helpers/asset-template.helper";

test.use({ serviceWorkers: "block" });
test.describe.configure({ timeout: 90000 });

/**
 * Test ID: AT-14
 * Role: Admin
 * Module: Asset Templates
 * Objective: Verify existing template edit/reset behavior.
 * Steps: Open an existing template, modify unsaved fields, cancel and reopen.
 * Expected Result: The reopened form matches the original state.
 * Data Safety: Read-only/cancelled mutation.
 * Known Defect: None identified
 */
test("Admin - AT-14 - Existing template edit and reset", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const s = await openTemplates(page);
  const item = firstTemplate(s.items);
  const form = await openEdit(page, item);
  const original = await snapshotEditForm(form.dialog);
  await form.name.fill("Unsaved template edit");
  await cancel(form.dialog);
  const reopened = await openEdit(page, item);
  expect(await snapshotEditForm(reopened.dialog)).toEqual(original);
  await cancel(reopened.dialog);
  expect(writes).toHaveLength(0);
});

/**
 * Test ID: AT-15
 * Role: Admin
 * Module: Asset Templates
 * Objective: Verify the template update request payload.
 * Steps: Modify an existing template and capture the blocked update request.
 * Expected Result: The request reflects the intended template fields and no persistent update occurs.
 * Data Safety: Blocked mutation; no template is modified.
 * Known Defect: None identified
 */
test("Admin - AT-15 - Template update request", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const s = await openTemplates(page);
  const item = firstTemplate(s.items);
  const form = await openEdit(page, item);
  const name = `AUTO-AT-EDIT-${Date.now()}`;
  await form.name.fill(name);
  await expect(form.name).toHaveValue(name);
  const save = form.dialog.getByRole("button", {
    name: /^(Save|Save Changes|Update|Update Asset Template|Update Template)$/i,
  });
  await expect(save).toHaveCount(1);
  const write = await capture(page, save, writes);
  expect(["PATCH", "PUT"]).toContain(write.method);
  expect(write.endpoint).toBe(`${endpoint}/${item.id}`);
  expect(write.payload).toEqual(expect.objectContaining({ name }));
});

/**
 * Test ID: AT-16
 * Role: Admin
 * Module: Asset Templates
 * Objective: Verify delete cancellation remains safe.
 * Steps: Open the delete action and cancel.
 * Expected Result: The dialog closes without any delete request.
 * Data Safety: Read-only/cancelled mutation; no template is deleted.
 * Known Defect: None identified
 */
test("Admin - AT-16 - Delete cancellation safety", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const s = await openTemplates(page);
  const item = firstTemplate(s.items);
  const row = templateRow(page, item.name);
  const original = await row.ariaSnapshot();
  // Handle native confirmation dialogs without accepting deletion.
  let nativeMessage = "";
  const handler = async (d: import("@playwright/test").Dialog) => {
    nativeMessage = d.message();
    await d.dismiss();
  };
  page.on("dialog", handler);
  try {
    await row.locator("button:has(svg.lucide-trash-2)").click();
    const dialog = page
      .getByRole("dialog")
      .or(page.getByRole("alertdialog"))
      .filter({ visible: true });
    await expect
      .poll(async () => Boolean(nativeMessage) || (await dialog.count()) > 0, {
        timeout: 5000,
      })
      .toBe(true);
    if (!nativeMessage) {
      console.log(await dialog.ariaSnapshot());
      await cancel(dialog);
    } else console.log("Native confirmation dismissed:", nativeMessage);
    await expect(row).toBeVisible();
    expect(await row.ariaSnapshot()).toBe(original);
    expect(writes).toHaveLength(0);
  } finally {
    page.off("dialog", handler);
  }
});
