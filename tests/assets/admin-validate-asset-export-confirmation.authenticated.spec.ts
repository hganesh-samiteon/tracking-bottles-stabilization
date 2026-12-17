import { test, expect } from "@playwright/test";
import { protectAssetListRequests } from "../../helpers/asset-list-filter.helper";
import { prepareAssetExport, openExportDialog } from "../../helpers/asset-export.helper";

test.use({ serviceWorkers: "block", acceptDownloads: true });
test.describe.configure({ timeout: 90000 });

// ==========================================
// AL-EX-01
// Confirmation and total asset count
// ==========================================

/**
 * Test ID: AL-EX-01
 * Role: Admin
 * Module: Assets
 * Objective: verify export confirmation and count.
 * Steps: Open the export dialog, inspect its count and controls, then cancel/close and verify no export starts.
 * Expected Result: Assertions confirm the stated behavior without persisting an application mutation.
 * Data Safety: Read-only export preview; no application writes.
 * Known Defect: None identified.
 */
test("Admin - AL-EX-01 - Verify export confirmation and count", async ({
  page,
}) => {
  const blockedWrites = await protectAssetListRequests(page);

  for (const kind of ["All", "Pallets"] as const) {
    const { total } = await prepareAssetExport(page, kind);

    const form = await openExportDialog(page, total);

    await expect(form.confirmButton).toBeEnabled();
    await expect(form.cancelButton).toBeEnabled();
    await expect(form.closeButton).toBeEnabled();

    console.log(await form.dialog.ariaSnapshot());

    await form.cancelButton.click();

    await expect(form.dialog).toBeHidden();
  }

  expect(blockedWrites).toHaveLength(0);
});

// ==========================================
// AL-EX-02
// Cancel and Close without downloading
// ==========================================

/**
 * Test ID: AL-EX-02
 * Role: Admin
 * Module: Assets
 * Objective: cancel and Close export confirmation.
 * Steps: Open the export dialog, inspect its count and controls, then cancel/close and verify no export starts.
 * Expected Result: Assertions confirm the stated behavior without persisting an application mutation.
 * Data Safety: Read-only export preview; no application writes.
 * Known Defect: None identified.
 */
test("Admin - AL-EX-02 - Cancel and Close export confirmation", async ({
  page,
}) => {
  const blockedWrites = await protectAssetListRequests(page);

  const { total } = await prepareAssetExport(page);

  const downloads: string[] = [];
  const exportRequests: string[] = [];

  page.on("download", (download) => {
    downloads.push(download.suggestedFilename());
  });

  page.on("request", (request) => {
    const url = new URL(request.url());

    if (
      url.pathname === "/api/proxy/assets" &&
      url.searchParams.get("limit") === "200"
    ) {
      exportRequests.push(request.url());
    }
  });

  for (const action of ["Cancel", "Close"] as const) {
    const form = await openExportDialog(page, total);

    if (action === "Cancel") {
      await form.cancelButton.click();
    } else {
      await form.closeButton.click();
    }

    await expect(form.dialog).toBeHidden();

    await expect(page.getByRole("main").getByRole("table")).toBeVisible();

    // Observe whether cancellation incorrectly
    // triggers a download.
    await page.waitForTimeout(1000);

    expect(downloads).toHaveLength(0);
    expect(exportRequests).toHaveLength(0);

    console.log(`${action}: no export triggered`);
  }

  expect(blockedWrites).toHaveLength(0);
});
