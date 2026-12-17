import { test, expect, type Page } from "@playwright/test";

import {
  openBulkUploadForm,
  createBulkUploadWorkbook,
  createCylinderRow,
  createPalletRow,
  protectBulkUploadRequests,
  type AssetKind,
  type AssetRow,
} from "../../../helpers/bulk-upload.helper";

test.use({
  serviceWorkers: "block",
});

type WorkbookFile = Awaited<ReturnType<typeof createBulkUploadWorkbook>>;

type PreviewResult = {
  success: boolean;
  data: {
    previewId: number;
    summary: {
      total: number;
      valid: number;
      invalid: number;
      kind: string;
    };
    items: {
      row: number;
      validationStatus: string;
      serialNumber: {
        value: unknown;
        status: string;
      };
      barcode: {
        value: unknown;
        status: string;
      };
    }[];
  };
};

// Generate a workbook containing one record
async function generateWorkbook(
  kind: AssetKind,
  fileName: string,
  overrides: AssetRow = {},
) {
  const row =
    kind === "cylinder"
      ? createCylinderRow(overrides)
      : createPalletRow(overrides);

  const workbook = await createBulkUploadWorkbook(kind, [row], { fileName });

  return { row, workbook };
}

// Locate the currently open Bulk Upload dialog
async function getBulkUploadDialog(page: Page) {
  const dialog = page.getByRole("dialog");

  await expect(dialog).toHaveCount(1);

  await expect(dialog).toBeVisible();

  await expect(
    dialog.getByRole("radio", {
      name: "Bulk Upload",
      exact: true,
    }),
  ).toBeChecked();

  const fileInput = dialog.locator('input[type="file"]');

  const previewButton = dialog.getByRole("button", {
    name: "Preview",
    exact: true,
  });

  await expect(fileInput).toHaveCount(1);

  return {
    dialog,
    fileInput,
    previewButton,
  };
}

// Assert a clean Bulk Upload form
async function verifyCleanForm(page: Page, previousFileName?: string) {
  const { dialog, fileInput, previewButton } = await getBulkUploadDialog(page);

  await expect(previewButton).toBeDisabled();

  await expect(
    dialog.getByText("Drag & drop your file here", {
      exact: true,
    }),
  ).toBeVisible();

  const selectedFileCount = await fileInput.evaluate(
    (element: HTMLInputElement) => element.files?.length ?? 0,
  );

  expect(selectedFileCount).toBe(0);

  if (previousFileName) {
    await expect(
      dialog.getByText(previousFileName, {
        exact: true,
      }),
    ).toHaveCount(0);
  }

  console.log("Clean Bulk Upload form: PASSED");

  return {
    dialog,
    fileInput,
    previewButton,
  };
}

// Select a workbook in the currently open dialog
async function selectWorkbook(page: Page, workbook: WorkbookFile) {
  const { dialog, fileInput, previewButton } = await getBulkUploadDialog(page);

  await fileInput.setInputFiles(workbook);

  await expect(
    dialog.getByText(workbook.name, {
      exact: true,
    }),
  ).toBeVisible();

  await expect(previewButton).toBeEnabled();

  console.log("Selected workbook:", workbook.name);

  return {
    dialog,
    previewButton,
  };
}

// Execute Preview and wait for actual records
async function previewWorkbook(
  page: Page,
  expectedKind: AssetKind,
  expectedValid: number,
  expectedInvalid: number,
) {
  const { previewButton } = await getBulkUploadDialog(page);

  const [response] = await Promise.all([
    page.waitForResponse(
      (response) => {
        const url = new URL(response.url());

        return (
          response.request().method() === "POST" &&
          url.origin === "https://bighorn-bottling.vercel.app" &&
          url.pathname === "/api/proxy/assets/bulk/preview"
        );
      },
      { timeout: 20000 },
    ),

    previewButton.click(),
  ]);

  expect(response.status()).toBe(201);

  const result = (await response.json()) as PreviewResult;

  expect(result.success).toBe(true);

  expect(result.data.previewId).toBeGreaterThan(0);

  expect(result.data.summary).toMatchObject({
    total: expectedValid + expectedInvalid,
    valid: expectedValid,
    invalid: expectedInvalid,
    kind: expectedKind,
  });

  await expect(
    page.getByRole("heading", {
      name: "Bulk Upload Preview",
      exact: true,
    }),
  ).toBeVisible();

  const previewPage = page.getByRole("main");

  const table = previewPage.getByRole("table");

  await expect(table).toBeVisible();

  await expect(
    table.getByRole("cell", {
      name: /Loading preview/i,
    }),
  ).toHaveCount(0);

  await expect(table.getByRole("row")).toHaveCount(
    expectedValid + expectedInvalid + 1,
  );

  await expect(
    table.getByRole("cell", {
      name: "Valid",
      exact: true,
    }),
  ).toHaveCount(expectedValid);

  await expect(
    table.getByRole("cell", {
      name: "Invalid",
      exact: true,
    }),
  ).toHaveCount(expectedInvalid);

  const uploadButton = previewPage.getByRole("button", {
    name: /^Upload \d+ Valid Rows?$/i,
  });

  await expect(uploadButton).toHaveText(
    `Upload ${expectedValid} Valid ${expectedValid === 1 ? "Row" : "Rows"}`,
  );

  if (expectedValid > 0) {
    await expect(uploadButton).toBeEnabled();
  } else {
    await expect(uploadButton).toBeDisabled();
  }

  console.log("\n========== PREVIEW SUMMARY ==========");

  console.table({
    previewId: result.data.previewId,
    ...result.data.summary,
  });

  return {
    result,
    previewPage,
    table,
    uploadButton,
  };
}

// Capture evidence
async function captureEvidence(page: Page, name: string) {
  await page.screenshot({
    path: test.info().outputPath(`${name}.png`),
    fullPage: true,
  });
}

// ==========================================
// BU-RS-01, BU-RS-02, BU-RS-03
// Cancel and reopen
// ==========================================

const cancelScenarios: {
  id: string;
  name: string;
  kind?: AssetKind;
}[] = [
  {
    id: "BU-RS-01",
    name: "Cancel without selecting workbook",
  },
  {
    id: "BU-RS-02",
    name: "Cancel after selecting Cylinder workbook",
    kind: "cylinder",
  },
  {
    id: "BU-RS-03",
    name: "Cancel after selecting Pallet workbook",
    kind: "pallet",
  },
];

for (const scenario of cancelScenarios) {
/**
 * Test ID: Each scenario's original ID appears in its generated title and source data
 * Role: Admin
 * Module: Asset Bulk Upload
 * Objective: Exercise each generated case using its scenario data while preserving the original ID, role, inputs, and assertions.
 * Steps: Apply each scenario data record's role, identifier, description, and inputs to the shared test flow.
 * Expected Result: Each generated case satisfies the assertions for its declared scenario data; an intercepted request does not imply persistence.
 * Data Safety: Allow only the narrowly scoped Bulk Upload preview request; persistent upload and unrelated writes remain blocked.
 */
  test(`Admin - ${scenario.id} - ${scenario.name}`, async ({ page }) => {
    const { blockedWrites, previewRequests } =
      await protectBulkUploadRequests(page);

    console.log(`\n========== ${scenario.id} ==========`);

    await openBulkUploadForm(page);

    await verifyCleanForm(page);

    let previousFileName: string | undefined;

    if (scenario.kind) {
      const { workbook } = await generateWorkbook(
        scenario.kind,
        `${scenario.id}-${scenario.kind}.xlsx`,
      );

      previousFileName = workbook.name;

      await selectWorkbook(page, workbook);
    }

    await captureEvidence(page, `${scenario.id}-before-cancel`);

    const { dialog } = await getBulkUploadDialog(page);

    await dialog
      .getByRole("button", {
        name: "Cancel",
        exact: true,
      })
      .click();

    await expect(page.getByRole("dialog")).toHaveCount(0);

    console.log("Cancel closed dialog: PASSED");

    // Reopen without page reload
    await page
      .getByRole("button", {
        name: "Add Asset",
        exact: true,
      })
      .click();

    await verifyCleanForm(page, previousFileName);

    await captureEvidence(page, `${scenario.id}-after-reopen`);

    expect(previewRequests).toHaveLength(0);
    expect(blockedWrites).toHaveLength(0);

    console.log("Previous workbook cleared: PASSED");

    console.log(`${scenario.id}: COMPLETED`);
  });
}

// ==========================================
// BU-RS-04, BU-RS-05
// Replace selected workbook before Preview
// ==========================================

const replacementScenarios: {
  id: string;
  firstKind: AssetKind;
  secondKind: AssetKind;
}[] = [
  {
    id: "BU-RS-04",
    firstKind: "cylinder",
    secondKind: "pallet",
  },
  {
    id: "BU-RS-05",
    firstKind: "pallet",
    secondKind: "cylinder",
  },
];

for (const scenario of replacementScenarios) {
/**
 * Test ID: Each scenario's original ID appears in its generated title and source data
 * Role: Admin
 * Module: Asset Bulk Upload
 * Objective: Exercise each generated case using its scenario data while preserving the original ID, role, inputs, and assertions.
 * Steps: Apply each scenario data record's role, identifier, description, and inputs to the shared test flow.
 * Expected Result: Each generated case satisfies the assertions for its declared scenario data; an intercepted request does not imply persistence.
 * Data Safety: Allow only the narrowly scoped Bulk Upload preview request; persistent upload and unrelated writes remain blocked.
 */
  test(`Admin - ${scenario.id} - Replace ${scenario.firstKind} with ${scenario.secondKind}`, async ({
    page,
  }) => {
    test.setTimeout(60000);

    const { blockedWrites, previewRequests } =
      await protectBulkUploadRequests(page);

    console.log(`\n========== ${scenario.id} ==========`);

    await openBulkUploadForm(page);

    const first = await generateWorkbook(
      scenario.firstKind,
      `${scenario.id}-first.xlsx`,
    );

    const second = await generateWorkbook(
      scenario.secondKind,
      `${scenario.id}-second.xlsx`,
    );

    await selectWorkbook(page, first.workbook);

    await selectWorkbook(page, second.workbook);

    const { dialog } = await getBulkUploadDialog(page);

    await expect(
      dialog.getByText(first.workbook.name, {
        exact: true,
      }),
    ).toHaveCount(0);

    console.log("Previous workbook name removed: PASSED");

    const { result, table } = await previewWorkbook(
      page,
      scenario.secondKind,
      1,
      0,
    );

    expect(result.data.items).toHaveLength(1);

    expect(result.data.items[0].serialNumber.value).toBe(
      second.row["Serial Number*"],
    );

    expect(result.data.items[0].barcode.value).toBe(second.row["Barcode*"]);

    await expect(
      table.getByText(String(second.row["Serial Number*"]), { exact: true }),
    ).toBeVisible();

    await expect(
      table.getByText(String(first.row["Serial Number*"]), { exact: true }),
    ).toHaveCount(0);

    console.log("Only replacement workbook previewed: PASSED");

    expect(previewRequests).toHaveLength(1);
    expect(blockedWrites).toHaveLength(0);

    await captureEvidence(page, `${scenario.id}-replacement-preview`);

    console.log(`${scenario.id}: COMPLETED`);
  });
}

// ==========================================
// BU-RS-06
// Upload another file from Preview
// ==========================================

/**
 * Test ID: BU-RS-06
 * Role: Admin
 * Module: Asset Bulk Upload
 * Objective: Verify Upload another file from Preview using the explicit actions and assertions in this test.
 * Steps: Follow the BU-RS-06 - Upload another file from Preview flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Allow only the narrowly scoped Bulk Upload preview request; persistent upload and unrelated writes remain blocked.
 */
test("Admin - BU-RS-06 - Upload another file from Preview", async ({
  page,
}) => {
  test.setTimeout(60000);

  const { blockedWrites, previewRequests } =
    await protectBulkUploadRequests(page);

  console.log("\n========== BU-RS-06 ==========");

  await openBulkUploadForm(page);

  const first = await generateWorkbook("cylinder", "BU-RS-06-cylinder.xlsx");

  await selectWorkbook(page, first.workbook);

  const firstPreview = await previewWorkbook(page, "cylinder", 1, 0);

  await firstPreview.previewPage
    .getByRole("button", {
      name: "Upload another file",
      exact: true,
    })
    .click();

  await verifyCleanForm(page, first.workbook.name);

  const second = await generateWorkbook("pallet", "BU-RS-06-pallet.xlsx");

  await selectWorkbook(page, second.workbook);

  const secondPreview = await previewWorkbook(page, "pallet", 1, 0);

  expect(secondPreview.result.data.previewId).not.toBe(
    firstPreview.result.data.previewId,
  );

  expect(secondPreview.result.data.items[0].serialNumber.value).toBe(
    second.row["Serial Number*"],
  );

  await expect(
    secondPreview.table.getByText(String(first.row["Serial Number*"]), {
      exact: true,
    }),
  ).toHaveCount(0);

  console.log("New preview ID: PASSED");
  console.log("Previous preview data cleared: PASSED");

  expect(previewRequests).toHaveLength(2);
  expect(blockedWrites).toHaveLength(0);

  await captureEvidence(page, "BU-RS-06-new-preview");

  console.log("BU-RS-06: COMPLETED");
});

// ==========================================
// BU-RS-07
// Back to Asset List
// ==========================================

/**
 * Test ID: BU-RS-07
 * Role: Admin
 * Module: Asset Bulk Upload
 * Objective: Verify Back to Asset List from Preview using the explicit actions and assertions in this test.
 * Steps: Follow the BU-RS-07 - Back to Asset List from Preview flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Allow only the narrowly scoped Bulk Upload preview request; persistent upload and unrelated writes remain blocked.
 */
test("Admin - BU-RS-07 - Back to Asset List from Preview", async ({ page }) => {
  test.setTimeout(60000);

  const { blockedWrites, previewRequests } =
    await protectBulkUploadRequests(page);

  console.log("\n========== BU-RS-07 ==========");

  await openBulkUploadForm(page);

  const { workbook } = await generateWorkbook("pallet", "BU-RS-07-pallet.xlsx");

  await selectWorkbook(page, workbook);

  const { previewPage } = await previewWorkbook(page, "pallet", 1, 0);

  await previewPage
    .getByRole("button", {
      name: "Back to Asset List",
      exact: true,
    })
    .click();

  const addAssetButton = page.getByRole("button", {
    name: "Add Asset",
    exact: true,
  });

  await expect(addAssetButton).toBeVisible();

  await expect(
    page.getByRole("heading", {
      name: "Bulk Upload Preview",
      exact: true,
    }),
  ).toHaveCount(0);

  console.log("Returned to Asset List: PASSED");

  await addAssetButton.click();

  await verifyCleanForm(page, workbook.name);

  expect(previewRequests).toHaveLength(1);
  expect(blockedWrites).toHaveLength(0);

  await captureEvidence(page, "BU-RS-07-clean-form");

  console.log("BU-RS-07: COMPLETED");
});

// ==========================================
// BU-RS-08
// Replace invalid Preview with valid workbook
// ==========================================

/**
 * Test ID: BU-RS-08
 * Role: Admin
 * Module: Asset Bulk Upload
 * Objective: Verify Replace invalid preview with valid workbook using the explicit actions and assertions in this test.
 * Steps: Follow the BU-RS-08 - Replace invalid preview with valid workbook flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected.
 * Data Safety: Allow only the narrowly scoped Bulk Upload preview request; persistent upload and unrelated writes remain blocked.
 */
test("Admin - BU-RS-08 - Replace invalid preview with valid workbook", async ({
  page,
}) => {
  test.setTimeout(60000);

  const { blockedWrites, previewRequests } =
    await protectBulkUploadRequests(page);

  console.log("\n========== BU-RS-08 ==========");

  await openBulkUploadForm(page);

  const invalid = await generateWorkbook("cylinder", "BU-RS-08-invalid.xlsx", {
    "Barcode*": "",
  });

  await selectWorkbook(page, invalid.workbook);

  const invalidPreview = await previewWorkbook(page, "cylinder", 0, 1);

  expect(invalidPreview.result.data.items[0].barcode).toMatchObject({
    status: "invalid",
    message: expect.stringMatching(/required/i),
  });

  await captureEvidence(page, "BU-RS-08-invalid-preview");

  await invalidPreview.previewPage
    .getByRole("button", {
      name: "Upload another file",
      exact: true,
    })
    .click();

  await verifyCleanForm(page, invalid.workbook.name);

  const valid = await generateWorkbook("cylinder", "BU-RS-08-valid.xlsx");

  await selectWorkbook(page, valid.workbook);

  const validPreview = await previewWorkbook(page, "cylinder", 1, 0);

  expect(validPreview.result.data.previewId).not.toBe(
    invalidPreview.result.data.previewId,
  );

  expect(validPreview.result.data.items[0].serialNumber.value).toBe(
    valid.row["Serial Number*"],
  );

  await expect(
    validPreview.table.getByText(/Barcode is required/i),
  ).toHaveCount(0);

  await expect(
    validPreview.table.getByText(String(invalid.row["Serial Number*"]), {
      exact: true,
    }),
  ).toHaveCount(0);

  console.log("Previous validation errors cleared: PASSED");

  console.log("New valid workbook accepted: PASSED");

  expect(previewRequests).toHaveLength(2);
  expect(blockedWrites).toHaveLength(0);

  await captureEvidence(page, "BU-RS-08-valid-preview");

  console.log("BU-RS-08: COMPLETED");
});
