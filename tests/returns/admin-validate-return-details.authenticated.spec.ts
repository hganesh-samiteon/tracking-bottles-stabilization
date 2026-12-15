import { test, expect, type Page, type Locator } from "@playwright/test";

import { openAssetList } from "../../helpers/asset-list-filter.helper";
import { protectAssetEditRequests } from "../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(90000);

const endpoint = "/api/proxy/truck-loads/returns";

type ReturnRecord = {
  id: number;
  isVendorPickup: boolean;
  fillStatus: string;
  customer: {
    id: number;
    name: string;
    partnerType: string;
  };
  order: {
    id: number;
    orderNumber: string;
  } | null;
  truck: {
    id: number;
    truckNumber: string;
  };
  warehouse: {
    id: number;
    name: string;
  };
  confirmedBy: {
    id: number;
    name: string;
  };
  confirmedAt: string;
  acceptedBy: string | null;
  notes: string | null;
  assetsCount: number;
  signatureImageUrl: string | null;
};

type ReturnDetail = ReturnRecord & {
  assets: {
    id: number;
    barcode: string;
    serialNumber: string;
    product: {
      name: string;
    };
  }[];
  pallets: unknown[];
  photos: string[];
};

function main(p: Page) {
  return p.getByRole("main");
}

function text(m: Locator, value: string) {
  return m.getByText(value, { exact: true }).filter({
    visible: true,
  });
}

function title(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function returnType(r: ReturnRecord) {
  return r.isVendorPickup ? "Vendor Pickup" : "Customer Return";
}

async function safe(p: Page, action: () => Promise<void>) {
  const writes = await protectAssetEditRequests(p);

  try {
    await action();
  } catch (error) {
    console.log("FAILURE SCREEN:", await main(p).ariaSnapshot());
    throw error;
  } finally {
    const unexpected = writes.filter(
      (w) =>
        !(
          w.origin === "https://events.mapbox.com" &&
          w.endpoint === "/events/v2" &&
          w.method === "POST"
        ),
    );

    console.log("UNEXPECTED WRITES:", JSON.stringify(unexpected));
    expect.soft(unexpected).toHaveLength(0);
  }
}

async function capture(p: Page, path: string, action: () => Promise<unknown>) {
  const pending = p.waitForResponse(
    (r) =>
      r.request().method() === "GET" &&
      new URL(r.url()).origin === new URL(p.url()).origin &&
      new URL(r.url()).pathname === path,
    { timeout: 20000 },
  );

  const [response] = await Promise.all([pending, action()]);

  expect(response.status()).toBe(200);

  const body = await response.json();
  expect(body.success).toBe(true);

  console.log("API:", response.status(), response.url());

  return body.data;
}

async function openList(p: Page) {
  await openAssetList(p);

  const sidebar = p.getByRole("complementary");

  const data = await capture(p, endpoint, () =>
    sidebar
      .getByRole("button", {
        name: "Returns",
        exact: true,
      })
      .click(),
  );

  const records = data.items as ReturnRecord[];

  expect(records.length, "Existing return required").toBeGreaterThan(0);

  await expect(main(p).getByRole("searchbox")).toBeVisible();

  return records;
}

async function openDetail(p: Page) {
  const records = await openList(p);

  // Select the existing customer return with bottles.
  const listed = records.find((r) => !r.isVendorPickup && r.assetsCount > 0);

  if (!listed) {
    throw new Error("Customer return fixture with bottles required");
  }

  const m = main(p);

  const row = m
    .getByRole("table")
    .locator("tbody tr")
    .filter({
      has: p.getByRole("cell", {
        name: listed.customer.name,
        exact: true,
      }),
    })
    .filter({
      has: p.getByRole("cell", {
        name: listed.truck.truckNumber,
        exact: true,
      }),
    });

  await expect(row).toHaveCount(1);

  const previousUrl = p.url();

  const detail = (await capture(p, `${endpoint}/${listed.id}`, () =>
    row
      .getByRole("cell", {
        name: listed.customer.name,
        exact: true,
      })
      .click(),
  )) as ReturnDetail;

  await expect(text(m, "Return Info")).toBeVisible();
  await expect(text(m, "Proof of Return")).toBeVisible();

  expect(detail.id).toBe(listed.id);

  console.log("RETURN DETAIL:", JSON.stringify(detail));

  return { m, detail, listed, previousUrl };
}

async function visibleText(m: Locator, value: string) {
  await expect(text(m, value).first()).toBeVisible();
}

async function bottleTable(m: Locator) {
  const table = m.getByRole("table").filter({
    has: m.page().getByRole("columnheader", {
      name: "Barcode",
      exact: true,
    }),
    visible: true,
  });

  await expect(table).toHaveCount(1);

  return table;
}

async function verifyImage(m: Locator, name: string, url: string) {
  const link = m.getByRole("link", {
    name,
    exact: true,
  });

  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute("href", url);

  const img = link.getByRole("img", {
    name,
    exact: true,
  });

  await expect(img).toBeVisible();
  await expect(img).toHaveAttribute("src", url);

  await expect
    .poll(
      async () =>
        img.evaluate((element) => {
          const image = element as HTMLImageElement;

          return image.complete && image.naturalWidth > 0;
        }),
      {
        timeout: 20000,
        message: `${name} must finish loading successfully`,
      },
    )
    .toBe(true);

  console.log("IMAGE LOADED:", name);
}

test("Admin - RET-11 - Return Details navigation", async ({ page: p }) =>
  safe(p, async () => {
    const { m, previousUrl } = await openDetail(p);

    expect(p.url()).toBe(previousUrl);

    await expect(
      m.getByRole("button", { name: "Back", exact: true }),
    ).toBeVisible();

    await expect(m.getByRole("searchbox")).toBeHidden();
    await visibleText(m, "Return Info");
  }));

test("Admin - RET-12 - List and detail API consistency", async ({ page: p }) =>
  safe(p, async () => {
    const { detail, listed } = await openDetail(p);

    expect(detail).toMatchObject(listed);
    expect(Array.isArray(detail.assets)).toBe(true);
    expect(Array.isArray(detail.pallets)).toBe(true);
    expect(Array.isArray(detail.photos)).toBe(true);
  }));

test("Admin - RET-13 - Return type and filled status", async ({ page: p }) =>
  safe(p, async () => {
    const { m, detail } = await openDetail(p);

    await visibleText(m, returnType(detail));
    await visibleText(m, title(detail.fillStatus));
  }));

test("Admin - RET-14 - Customer and partner information", async ({ page: p }) =>
  safe(p, async () => {
    const { m, detail } = await openDetail(p);

    await visibleText(m, "Customer & Branch");
    await visibleText(m, "Customer / Vendor");
    await visibleText(m, detail.customer.name);
    await visibleText(m, "Partner Type");
    await visibleText(m, title(detail.customer.partnerType));
  }));

test("Admin - RET-15 - Branch and truck information", async ({ page: p }) =>
  safe(p, async () => {
    const { m, detail } = await openDetail(p);

    await visibleText(m, "Branch");
    await visibleText(m, detail.warehouse.name);
    await visibleText(m, "Truck");
    await visibleText(m, detail.truck.truckNumber);
  }));

test("Admin - RET-16 - Confirmation date and user", async ({ page: p }) =>
  safe(p, async () => {
    const { m, detail } = await openDetail(p);

    await visibleText(m, "Confirmed By");
    await visibleText(m, detail.confirmedBy.name);
    await visibleText(m, "Confirmed At");

    const date = new Date(detail.confirmedAt);

    expect(Number.isNaN(date.getTime())).toBe(false);

    const formatted = await p.evaluate((value) => {
      return new Date(value)
        .toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })
        .replace(/,/g, "");
    }, detail.confirmedAt);

    await visibleText(m, formatted);
  }));

test("Admin - RET-17 - Accepted-by and notes", async ({ page: p }) =>
  safe(p, async () => {
    const { m, detail } = await openDetail(p);

    await visibleText(m, "Accepted By");
    await visibleText(m, detail.acceptedBy || "—");
    await visibleText(m, "Notes");

    const notesLabel = text(m, "Notes");
    await expect(notesLabel).toHaveCount(1);

    await expect(notesLabel.locator("..")).toContainText(detail.notes || "—");
  }));

test("Admin - RET-18 - Bottle and pallet counts", async ({ page: p }) =>
  safe(p, async () => {
    const { m, detail } = await openDetail(p);

    expect(detail.assetsCount).toBe(
      detail.assets.length + detail.pallets.length,
    );

    await visibleText(m, `Returned Bottles (${detail.assets.length})`);

    for (const [label, count] of [
      ["Bottles", detail.assets.length],
      ["Pallets", detail.pallets.length],
    ] as const) {
      const labels = text(m, label);

      expect(await labels.count()).toBeGreaterThan(0);

      for (const item of await labels.all()) {
        await expect(
          item.locator("..").getByText(String(count), {
            exact: true,
          }),
        ).toBeVisible();
      }
    }
  }));

test("Admin - RET-19 - Returned asset table headers", async ({ page: p }) =>
  safe(p, async () => {
    const { m } = await openDetail(p);

    const table = await bottleTable(m);

    await expect(table.getByRole("columnheader")).toHaveText([
      "Barcode",
      "Serial No.",
      "Product",
    ]);
  }));

test("Admin - RET-20 - Returned asset API and UI consistency", async ({
  page: p,
}) =>
  safe(p, async () => {
    const { m, detail } = await openDetail(p);

    const table = await bottleTable(m);
    const rows = table.locator("tbody tr");

    await expect(rows).toHaveCount(detail.assets.length);

    for (const asset of detail.assets) {
      const row = rows.filter({
        has: p.getByRole("cell", {
          name: asset.barcode,
          exact: true,
        }),
      });

      await expect(row).toHaveCount(1);

      await expect(row.getByRole("cell")).toHaveText([
        asset.barcode,
        asset.serialNumber,
        asset.product.name,
      ]);
    }
  }));

test("Admin - RET-21 - Signature URL and image loading", async ({ page: p }) =>
  safe(p, async () => {
    const { m, detail } = await openDetail(p);

    expect(detail.signatureImageUrl).toBeTruthy();

    await verifyImage(m, "Signature", detail.signatureImageUrl!);
  }));

test("Admin - RET-22 - Return photo URL and image loading", async ({
  page: p,
}) =>
  safe(p, async () => {
    const { m, detail } = await openDetail(p);

    expect(detail.photos.length).toBeGreaterThan(0);

    for (const [index, url] of detail.photos.entries()) {
      await verifyImage(m, `Return photo ${index + 1}`, url);
    }
  }));

test("Admin - RET-23 - Associated order and read-only controls", async ({
  page: p,
}) =>
  safe(p, async () => {
    const { m, detail, listed } = await openDetail(p);

    expect(detail.order).not.toBeNull();
    expect(detail.order).toEqual(listed.order);

    expect(detail.order!.id).toBeGreaterThan(0);
    expect(detail.order!.orderNumber.trim()).not.toBe("");

    await expect(
      m
        .getByRole("button", {
          name: /^(edit|delete|save|update|cancel return)/i,
        })
        .filter({ visible: true }),
    ).toHaveCount(0);

    await expect(m.getByRole("textbox").filter({ visible: true })).toHaveCount(
      0,
    );

    console.log("ASSOCIATED ORDER:", JSON.stringify(detail.order));
  }));

test("Admin - RET-24 - Back navigation and list restoration", async ({
  page: p,
}) =>
  safe(p, async () => {
    const { m, listed } = await openDetail(p);

    await m
      .getByRole("button", {
        name: "Back",
        exact: true,
      })
      .click();

    await expect(m.getByRole("searchbox")).toBeVisible();
    await expect(text(m, "Return Info")).toBeHidden();

    const table = m.getByRole("table").filter({
      visible: true,
    });

    await expect(
      table
        .getByRole("cell", {
          name: listed.customer.name,
          exact: true,
        })
        .first(),
    ).toBeVisible();

    await expect(table.getByRole("columnheader")).toHaveCount(8);
  }));
