import { expect, type Page, type Locator } from "@playwright/test";

import { protectAssetEditRequests } from "./asset-edit.helper";
import {
  delivery,
  pretty,
  text,
  type Order,
} from "./orders.shared.helper";

export * from "./orders.shared.helper";

export async function header(container: Locator, order: Order) {
  for (const value of [
    "Order Info",
    "Order Number",
    order.orderNumber,
    pretty(order.orderType),
    order.warehouse.name,
    delivery(order),
  ])
    await expect(text(container, value)).toBeVisible();
  await expect(container).toContainText(pretty(order.status));
}

export async function items(container: Locator, order: Order) {
  const table = container
    .getByRole("table")
    .filter({
      has: container
        .page()
        .getByRole("columnheader", { name: "Product", exact: true }),
    })
    .filter({ visible: true });
  console.log(
    "ORDER ITEMS API:",
    JSON.stringify(
      order.lines.map((line) => ({
        product: line.product.name,
        ordered: line.qtyOrdered,
        delivered: line.qtyDelivered,
        uom: line.uom.name,
        assets: line.deliveredCylinders?.map((asset) => ({
          barcode: asset.barcode,
          serialNumber: asset.serialNumber,
          status: asset.orderAssetStatus,
        })),
      })),
    ),
  );
  console.log(
    "VISIBLE TABLES:",
    await container.getByRole("table").filter({ visible: true }).count(),
  );
  await expect(table).toHaveCount(1);
  for (const heading of ["Product", "Ordered", "Delivered", "UOM"])
    await expect(
      table.getByRole("columnheader", { name: heading, exact: true }),
    ).toBeVisible();

  // Match direct four-cell product rows, excluding nested asset containers.
  const actual = await table.evaluate((element) =>
    Array.from(element.querySelectorAll(":scope > tbody > tr"))
      .map((row) =>
        Array.from(row.children)
          .filter((cell) => cell.tagName === "TD")
          .map((cell) => cell.textContent?.trim() ?? ""),
      )
      .filter((cells) => cells.length === 4)
      .map((cells) => [cells[0], Number(cells[1]), Number(cells[2]), cells[3]]),
  );
  const expected = order.lines.map((line) => [
    line.product.name,
    Number(line.qtyOrdered),
    Number(line.qtyDelivered),
    line.uom.name,
  ]);
  console.log("ORDER ITEMS UI:", JSON.stringify(actual));
  expect(actual.map((value) => JSON.stringify(value)).sort()).toEqual(
    expected.map((value) => JSON.stringify(value)).sort(),
  );
  for (const line of order.lines)
    for (const asset of line.deliveredCylinders ?? []) {
      const row = container
        .getByRole("row")
        .filter({
          has: container
            .page()
            .getByRole("cell", { name: asset.barcode, exact: true }),
        })
        .filter({
          has: container
            .page()
            .getByRole("cell", { name: asset.serialNumber, exact: true }),
        })
        .filter({ visible: true });
      // Outer product table rows may also contain the nested row; select the actual three-cell row.
      const exact = row.filter({ hasNot: container.page().getByRole("table") });
      await expect(exact).toHaveCount(1);
      await expect(
        exact.getByRole("cell", {
          name: pretty(asset.orderAssetStatus),
          exact: true,
        }),
      ).toBeVisible();
    }
}

export async function safe(page: Page, run: () => Promise<void>) {
  const writes = await protectAssetEditRequests(page);
  try {
    await run();
  } finally {
    const unexpected = writes.filter(
      (write) =>
        !(
          write.origin === "https://events.mapbox.com" &&
          write.endpoint === "/events/v2" &&
          write.method === "POST"
        ),
    );
    console.log(
      "BLOCKED MAPBOX TELEMETRY:",
      writes.length - unexpected.length,
      "UNEXPECTED WRITES:",
      JSON.stringify(unexpected),
    );
    expect(unexpected).toHaveLength(0);
  }
}

export const OPEN = "S201752",
  INTER = "ML/INT/01889",
  PO = "P735458",
  PICKUP = "S201751",
  TRANSIT = "HOU/INT/00611";

export { protectAssetEditRequests };
