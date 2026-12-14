import { expect, type Page } from "@playwright/test";

export type Asset = {
  id: number;
  serialNumber: string;
  barcode: string;

  branch: {
    id: number;
    name: string;
  } | null;

  assetTypeId: number;

  type: {
    id: number;
    name: string;
    code: string;
    isPallet: boolean;
  };

  isPallet: boolean;
  fillStatus: string | null;
  isActive: boolean;
  status: string;
  productCode: string | null;
};

export type AssetListResponse = {
  success: boolean;

  data: {
    assets: Asset[];

    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };

    displayCounts: Record<string, number>;
  };
};

export type AssetFilters = {
  branch?: string;
  status?: string;
  assetType?: string;
  kind?: "All" | "Pallets" | "Cylinders";
  fillStatus?: "All Filled Statuses" | "Full" | "Empty";
  assetState?: "All" | "Active" | "Inactive";
};

export type AssetListResult = {
  params: Record<string, string>;
  response: AssetListResponse;
};

const ORIGIN = "https://bighorn-bottling.vercel.app";

const ASSET_ENDPOINT = "/api/proxy/assets";

const STATUS_MAP: Record<string, string> = {
  "In House": "IN_HOUSE",
  "In Transit": "IN_TRANSIT",
  Loaded: "LOADED",
  Refilling: "REFILLING",
  "With Customer": "WITH_CUSTOMER",
  Lost: "LOST",
  Damaged: "DAMAGED",
  Condemned: "CONDEMNED",
};

const STATUS_LABELS: Record<string, string> = {
  IN_HOUSE: "In House",
  IN_TRANSIT: "In Transit",
  LOADED: "Loaded",
  REFILLING: "Refilling",
  WITH_CUSTOMER: "With Customer",
  LOST: "Lost",
  DAMAGED: "Damaged",
  CONDEMNED: "Condemned",
  DAMAGE: "Damaged",
};

// Protect against unintended writes
export async function protectAssetListRequests(page: Page) {
  const blockedWrites: string[] = [];

  await page.context().route("**/*", async (route) => {
    const request = route.request();

    if (["GET", "HEAD", "OPTIONS"].includes(request.method())) {
      await route.continue();
      return;
    }

    blockedWrites.push(
      `${request.method()} ${new URL(request.url()).pathname}`,
    );

    await route.abort("blockedbyclient");
  });

  return blockedWrites;
}

// Capture the next Asset List API response
export async function captureAssetListResponse(
  page: Page,
  action: () => Promise<unknown>,
): Promise<AssetListResult> {
  const [response] = await Promise.all([
    page.waitForResponse(
      (response) => {
        const url = new URL(response.url());

        return (
          response.request().method() === "GET" &&
          url.origin === ORIGIN &&
          url.pathname === ASSET_ENDPOINT
        );
      },
      { timeout: 20000 },
    ),

    action(),
  ]);

  expect(response.status()).toBe(200);

  const body = (await response.json()) as AssetListResponse;

  expect(body.success).toBe(true);

  expect(Array.isArray(body.data.assets)).toBe(true);

  const params = Object.fromEntries(
    new URL(response.url()).searchParams.entries(),
  );

  return {
    params,
    response: body,
  };
}

// Navigate to the existing Asset List
export async function openAssetList(page: Page) {
  await page.goto("/dashboard");

  await expect(page).toHaveURL(/dashboard/);

  const assetsMenu = page.getByRole("button", {
    name: "Assets",
    exact: true,
  });

  await expect(assetsMenu).toBeVisible({
    timeout: 20000,
  });

  const baseline = await captureAssetListResponse(page, async () => {
    await assetsMenu.click();
  });

  const main = page.getByRole("main");

  await expect(main.getByRole("table")).toBeVisible({
    timeout: 20000,
  });

  await expect(
    main.getByRole("button", {
      name: "Filters",
      exact: true,
    }),
  ).toBeEnabled();

  expect(baseline.response.data.pagination.page).toBe(1);

  await validateAssetListUI(page, baseline);

  console.log("Asset List navigation: PASSED");

  return baseline;
}

// Open the confirmed Filter Assets dialog
export async function openAssetFilters(page: Page) {
  const dialog = page.getByRole("dialog", {
    name: "Filter Assets",
  });

  if (!(await dialog.isVisible())) {
    await page
      .getByRole("main")
      .getByRole("button", {
        name: /^Filters(?:\s+\d+)?$/,
        exact: true,
      })
      .click();
  }

  await expect(dialog).toBeVisible();

  await expect(dialog.getByRole("combobox")).toHaveCount(5);

  return dialog;
}

export function dropdownText(value: string): RegExp {
  const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  return new RegExp(`^\\s*${escaped}\\s*▼?\\s*$`);
}

// Select a dropdown option
async function selectFilterDropdown(
  page: Page,
  index: number,
  value: string,
) {
  const dialog = await openAssetFilters(page);

  const dropdown = dialog.getByRole("combobox").nth(index);

  await expect(dropdown).toBeEnabled();

  const expectedText = dropdownText(value);

  if (expectedText.test(await dropdown.innerText())) {
    return;
  }

  await dropdown.click();

  const option = page
    .getByRole("option", {
      name: value,
      exact: true,
    })
    .filter({ visible: true });

  await expect(option).toHaveCount(1);

  await option.click();

  await expect(dropdown).toHaveText(expectedText);

  console.log("Selected dropdown:", value);
}

// Select a branch from the custom Branch control
async function selectBranch(
  page: Page,
  branchName: string,
) {
  const dialog = await openAssetFilters(page);

  const branchButton = dialog.getByRole("button", {
    name: "All Branches",
    exact: true,
  });

  await expect(branchButton).toBeVisible();

  await branchButton.click();

  console.log("\n========== BRANCH OPTIONS ==========");

  console.log(await dialog.ariaSnapshot());

  const branchOptionsDialog = page
    .getByRole("dialog")
    .filter({ hasText: branchName });

  await expect(branchOptionsDialog).toHaveCount(1);

  const branchOption = branchOptionsDialog
    .getByText(branchName, {
      exact: true,
    })
    .filter({ visible: true });

  await expect(branchOption).toHaveCount(1);

  await branchOption.click();

  await dialog.getByRole("heading", {
    name: "Filter Assets",
    exact: true,
  }).click();

  console.log("Selected branch:", branchName);

  console.log(await dialog.ariaSnapshot());
}

// Populate the filter dialog
export async function setAssetFilters(page: Page, filters: AssetFilters) {
  await openAssetFilters(page);

  if (filters.branch !== undefined) {
    await selectBranch(page, filters.branch);
  }

  if (filters.status !== undefined) {
    await selectFilterDropdown(page, 0, filters.status);
  }

  if (filters.kind !== undefined) {
    await selectFilterDropdown(page, 2, filters.kind);
  }

  if (filters.assetType !== undefined) {
    await selectFilterDropdown(page, 1, filters.assetType);
  }

  if (filters.fillStatus !== undefined) {
    await selectFilterDropdown(page, 3, filters.fillStatus);
  }

  if (filters.assetState !== undefined) {
    await selectFilterDropdown(page, 4, filters.assetState);
  }
}

// Apply filters and capture the backend result
export async function applyAssetFilters(
  page: Page,
  filters: AssetFilters,
): Promise<AssetListResult> {
  await setAssetFilters(page, filters);

  const dialog = await openAssetFilters(page);

  console.log(
    "\n========== FINAL FILTER STATE ==========",
  );

  console.log(await dialog.ariaSnapshot());

  const result = await captureAssetListResponse(page, async () => {
    await dialog
      .getByRole("button", {
        name: "Apply Filters",
        exact: true,
      })
      .click();
  });

  await expect(dialog).toBeHidden();

  console.log("\n========== APPLIED FILTERS ==========");

  console.log(filters);

  console.log("\n========== API QUERY PARAMETERS ==========");

  console.log(result.params);

  console.log("\n========== FILTERED PAGINATION ==========");

  console.log(result.response.data.pagination);

  return result;
}

// Validate actual API records against selected filters
export function validateFilteredAssets(
  result: AssetListResult,
  filters: AssetFilters,
) {
  const { assets, pagination } = result.response.data;

  expect(assets.length).toBeLessThanOrEqual(pagination.limit);

  expect(pagination.total).toBeGreaterThanOrEqual(assets.length);

  expect(new Set(assets.map((asset) => asset.id)).size).toBe(assets.length);

  if (pagination.total > 0) {
    expect(assets.length).toBeGreaterThan(0);
  }

  for (const asset of assets) {
    if (filters.branch) {
      expect
        .soft(asset.branch?.name, `Branch for asset ${asset.id}`)
        .toBe(filters.branch);
    }

    if (filters.assetType && filters.assetType !== "All Types") {
      expect.soft(asset.type.name).toBe(filters.assetType);
    }

    if (filters.status && filters.status !== "All Statuses") {
      const expectedStatus = STATUS_MAP[filters.status];

      expect(expectedStatus).toBeDefined();

      expect.soft(asset.status).toBe(expectedStatus);
    }

    if (filters.kind === "Pallets") {
      expect.soft(asset.isPallet).toBe(true);
    }

    if (filters.kind === "Cylinders") {
      expect.soft(asset.isPallet).toBe(false);
    }

    if (filters.fillStatus && filters.fillStatus !== "All Filled Statuses") {
      expect.soft(asset.fillStatus).toBe(filters.fillStatus.toUpperCase());
    }

    if (filters.assetState === "Active") {
      expect.soft(asset.isActive).toBe(true);
    }

    if (filters.assetState === "Inactive") {
      expect.soft(asset.isActive).toBe(false);
    }
  }

  console.log("\n========== FILTERED ASSETS ==========");

  console.table(
    assets.map((asset) => ({
      id: asset.id,
      serialNumber: asset.serialNumber,
      branch: asset.branch?.name,
      type: asset.type.name,
      isPallet: asset.isPallet,
      fillStatus: asset.fillStatus,
      isActive: asset.isActive,
      status: asset.status,
    })),
  );
}

// Verify the rendered table matches API records
export async function validateAssetListUI(page: Page, result: AssetListResult) {
  const { assets, pagination } = result.response.data;

  const main = page.getByRole("main");

  const table = main.getByRole("table");

  await expect(table).toBeVisible();

  if (assets.length === 0) {
    expect(pagination.total).toBe(0);

    await expect(
      main.getByText("Results 0 rows", {
        exact: false,
      }),
    ).toBeVisible();

    const dataRows = table.getByRole("row").filter({
      has: page.getByRole("cell"),
    });

    // A single empty-state row is acceptable.
    await expect(dataRows).toHaveCount((await dataRows.count()) === 0 ? 0 : 1);

    for (const row of await dataRows.all()) {
      await expect(row.getByRole("cell")).toHaveCount(1);
    }

    console.log("Empty result state verified.");

    return;
  }

  await expect(table.getByRole("row")).toHaveCount(assets.length + 1);

  for (const asset of assets) {
    const row = table.getByRole("row").filter({
      has: page.getByRole("cell", {
        name: asset.serialNumber,
        exact: true,
      }),
    });

    await expect(row).toHaveCount(1);

    const cells = row.getByRole("cell");

    await expect(cells).toHaveCount(10);

    await expect(cells.nth(0)).toHaveText(asset.serialNumber);

    await expect(cells.nth(1)).toHaveText(asset.barcode);

    await expect(cells.nth(2)).toHaveText(asset.branch?.name ?? "-");

    await expect(cells.nth(3)).toHaveText(asset.type.name);

    await expect(cells.nth(4)).toHaveText(asset.productCode ?? "-");

    const expectedFillStatus =
      asset.fillStatus === null
        ? "—"
        : asset.fillStatus.charAt(0).toUpperCase() +
          asset.fillStatus.slice(1).toLowerCase();

    await expect(cells.nth(6)).toHaveText(expectedFillStatus);

    const expectedStatus = STATUS_LABELS[asset.status];

    expect(expectedStatus).toBeDefined();

    await expect(cells.nth(7)).toHaveText(expectedStatus);

    await expect(cells.nth(8)).toHaveText(
      asset.isActive ? "Active" : "Inactive",
    );
  }

  const start = (pagination.page - 1) * pagination.limit + 1;

  const end = Math.min(
    pagination.page * pagination.limit,
    pagination.total,
  );

  const paginationText = new RegExp(
    `^${start}\\s*[-–]\\s*${end}\\s+of\\s+${pagination.total}$`,
  );

  await expect(main.getByText(paginationText)).toBeVisible();

  console.log(
    `Pagination verified: ${start}-${end} of ${pagination.total}`,
  );

  console.log("API and UI consistency: PASSED");
}
