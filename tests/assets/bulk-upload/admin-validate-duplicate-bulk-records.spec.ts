import { test } from "@playwright/test";

import {
  runBulkUploadPreviewScenario,
  type BulkPreviewScenario,
} from "../../../helpers/bulk-upload-preview.helper";

test.use({ serviceWorkers: "block" });

const scenarios: BulkPreviewScenario[] = [
  {
    id: "BU-DP-01",
    kind: "cylinder",
    name: "Duplicate Cylinder Serial Number",
    mode: "duplicate-serial",
  },
  {
    id: "BU-DP-02",
    kind: "cylinder",
    name: "Duplicate Cylinder Barcode",
    mode: "duplicate-barcode",
  },
  {
    id: "BU-DP-03",
    kind: "pallet",
    name: "Duplicate Pallet Serial Number",
    mode: "duplicate-serial",
  },
  {
    id: "BU-DP-04",
    kind: "pallet",
    name: "Duplicate Pallet Barcode",
    mode: "duplicate-barcode",
  },
  {
    id: "BU-DP-05",
    kind: "cylinder",
    name: "Identical Cylinder records",
    mode: "identical-records",
  },
  {
    id: "BU-DP-06",
    kind: "pallet",
    name: "Identical Pallet records",
    mode: "identical-records",
  },
];

for (const scenario of scenarios) {
  /**
   * Test IDs: BU-DP-01 through BU-DP-06
   * Role: Admin
   * Module: Asset Bulk Upload
   * Objective: Verify duplicate serial numbers, duplicate barcodes, and identical records for Cylinders and Pallets.
   * Steps: Generate the scenario workbook, submit the permitted preview request, and compare API results with the preview UI.
   * Expected Result: Row validation, summary, and Upload-button state match the scenario expectations.
   * Data Safety: The exact bulk-preview POST is permitted; all other writes are blocked, and Upload is not clicked.
   */
  test(`Admin - ${scenario.id} - ${scenario.name}`, async ({ page }) => {
    test.setTimeout(60000);
    await runBulkUploadPreviewScenario(page, scenario, test.info());
  });
}
