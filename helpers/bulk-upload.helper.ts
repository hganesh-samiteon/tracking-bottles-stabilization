import ExcelJS from "exceljs";
import { expect, type Page } from "@playwright/test";

import { openAddAssetForm } from "./cylinder-form.helper";

export type AssetKind = "cylinder" | "pallet";

export type AssetRow = Record<string, ExcelJS.CellValue>;

export const CYLINDER_HEADERS = [
  "Serial Number*",
  "Barcode*",
  "Branch*",
  "Product Code*",
  "Asset Type*",
  "Description",
  "Mfg Date*",
  "Last Test Date*",
  "Re-test Date*",
  "Ownership*",
  "Sale-able*",
  "Capacity*",
  "Manufacturer*",
  "Valve*",
];

export const PALLET_HEADERS = [
  "Serial Number*",
  "Barcode*",
  "Branch*",
  "Asset Type*",
  "Manufacturer*",
  "Ownership*",
  "Description",
];

// Open Bulk Upload form
export async function openBulkUploadForm(page: Page) {
  const dialog = await openAddAssetForm(page);

  await dialog
    .getByRole("radio", {
      name: "Bulk Upload",
      exact: true,
    })
    .check();

  const fileInput = dialog.locator('input[type="file"]');

  const previewButton = dialog.getByRole("button", {
    name: "Preview",
    exact: true,
  });

  await expect(fileInput).toHaveCount(1);
  await expect(previewButton).toBeVisible();

  return {
    dialog,
    fileInput,
    previewButton,
  };
}

// Generate a sample Cylinder row
export function createCylinderRow(overrides: AssetRow = {}): AssetRow {
  const timestamp = nextUniqueTimestamp();

  return {
    "Serial Number*": `AUTO-BU-CYL-${timestamp}`,
    "Barcode*": `CY${timestamp}`,
    "Branch*": "Carlsbad",
    "Product Code*": "CYL-AC-145-510",
    "Asset Type*": "AC-145",
    Description: "Automation bulk Cylinder",
    "Mfg Date*": new Date("2020-03-01T00:00:00Z"),
    "Last Test Date*": new Date("2022-03-01T00:00:00Z"),
    "Re-test Date*": new Date("2030-03-01T00:00:00Z"),
    "Ownership*": "Company Owned",
    "Sale-able*": "Yes",
    "Capacity*": "Agent",
    "Manufacturer*": "ABC Industries",
    "Valve*": "Sky",
    ...overrides,
  };
}

// Generate a sample Pallet row
export function createPalletRow(overrides: AssetRow = {}): AssetRow {
  const timestamp = nextUniqueTimestamp();

  return {
    "Serial Number*": `AUTO-BU-PL-${timestamp}`,
    "Barcode*": `PL${timestamp}`,
    "Branch*": "Carlsbad",
    "Asset Type*": "CYL-PAL RENTAL",
    "Manufacturer*": "ABC Industries",
    "Ownership*": "Company Owned",
    Description: "Automation bulk Pallet",
    ...overrides,
  };
}

// Generate Excel workbook in memory
export async function createBulkUploadWorkbook(
  kind: AssetKind,
  rows: AssetRow[],
  options: {
    omitHeaders?: string[];
    fileName?: string;
  } = {},
) {
  const workbook = new ExcelJS.Workbook();

  const worksheet = workbook.addWorksheet("Assets");

  const headers = (
    kind === "cylinder" ? CYLINDER_HEADERS : PALLET_HEADERS
  ).filter((header) => !options.omitHeaders?.includes(header));

  worksheet.addRow(headers);

  for (const row of rows) {
    worksheet.addRow(headers.map((header) => row[header] ?? null));
  }

  worksheet.eachRow((row) => {
    row.eachCell((cell) => {
      if (cell.value instanceof Date) {
        cell.numFmt = "mm/dd/yyyy";
      }
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();

  return {
    name: options.fileName ?? `${kind}-automation-${Date.now()}.xlsx`,

    mimeType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",

    buffer: Buffer.from(buffer),
  };
}
export async function protectBulkUploadRequests(page: Page) {
  const blockedWrites: string[] = [];

  const previewRequests: {
    method: string;
    endpoint: string;
  }[] = [];

  const previewResponses: {
    status: number;
    body: unknown;
  }[] = [];

  // Capture actual Preview API responses
  page.on("response", async (response) => {
    const url = new URL(response.url());

    if (
      response.request().method() === "POST" &&
      url.pathname === "/api/proxy/assets/bulk/preview" &&
      url.origin === "https://bighorn-bottling.vercel.app"
    ) {
      let body: unknown;

      try {
        body = await response.json();
      } catch {
        body = await response.text().catch(() => null);
      }

      previewResponses.push({
        status: response.status(),
        body,
      });
    }
  });

  await page.context().route("**/*", async (route) => {
    const request = route.request();

    const method = request.method();

    const url = new URL(request.url());

    // Allow normal read requests
    if (["GET", "HEAD", "OPTIONS"].includes(method)) {
      await route.continue();
      return;
    }

    // Allow only the specific Bulk Preview endpoint
    if (
      method === "POST" &&
      url.origin === "https://bighorn-bottling.vercel.app" &&
      url.pathname === "/api/proxy/assets/bulk/preview"
    ) {
      previewRequests.push({
        method,
        endpoint: url.pathname,
      });

      console.log("Allowed Preview request:", url.pathname);

      await route.continue();
      return;
    }

    // Block all other write operations
    blockedWrites.push(`${method} ${url.pathname}`);

    await route.abort("blockedbyclient");
  });

  return {
    blockedWrites,
    previewRequests,
    previewResponses,
  };
}
let lastIdentifierTimestamp = 0;

function nextUniqueTimestamp(): number {
  lastIdentifierTimestamp = Math.max(Date.now(), lastIdentifierTimestamp + 1);

  return lastIdentifierTimestamp;
}
