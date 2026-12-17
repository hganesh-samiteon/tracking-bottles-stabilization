import { test } from "@playwright/test";

import {
  runBulkUploadPreviewScenario,
  type BulkPreviewScenario,
} from "../../../helpers/bulk-upload-preview.helper";

test.use({ serviceWorkers: "block" });

const scenarios: BulkPreviewScenario[] = [
  {
    id: "BU-MX-01",
    kind: "cylinder",
    name: "Three valid Cylinders",
    mode: "all-valid",
    expectedValid: 3,
    expectedInvalid: 0,
  },
  {
    id: "BU-MX-02",
    kind: "pallet",
    name: "Three valid Pallets",
    mode: "all-valid",
    expectedValid: 3,
    expectedInvalid: 0,
  },
  {
    id: "BU-MX-03",
    kind: "cylinder",
    name: "Two valid and one invalid Cylinder",
    mode: "mixed",
    expectedValid: 2,
    expectedInvalid: 1,
  },
  {
    id: "BU-MX-04",
    kind: "pallet",
    name: "Two valid and one invalid Pallet",
    mode: "mixed",
    expectedValid: 2,
    expectedInvalid: 1,
  },
  {
    id: "BU-MX-05",
    kind: "cylinder",
    name: "Three invalid Cylinders",
    mode: "all-invalid",
    expectedValid: 0,
    expectedInvalid: 3,
  },
  {
    id: "BU-MX-06",
    kind: "pallet",
    name: "Three invalid Pallets",
    mode: "all-invalid",
    expectedValid: 0,
    expectedInvalid: 3,
  },
];

for (const scenario of scenarios) {
  /**
   * Test IDs: BU-MX-01 through BU-MX-06
   * Role: Admin
   * Module: Asset Bulk Upload
   * Objective: Verify all-valid, mixed-validity, and all-invalid Cylinder and Pallet workbooks.
   * Steps: Generate the scenario workbook, submit the permitted preview request, and compare API results with the preview UI.
   * Expected Result: Row validation, summary, and Upload-button state match the scenario expectations.
   * Data Safety: The exact bulk-preview POST is permitted; all other writes are blocked, and Upload is not clicked.
   */
  test(`Admin - ${scenario.id} - ${scenario.name}`, async ({ page }) => {
    test.setTimeout(60000);
    await runBulkUploadPreviewScenario(page, scenario, test.info());
  });
}
