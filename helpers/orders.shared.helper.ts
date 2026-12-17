import {
  expect,
  type Locator,
  type Page,
  type Response,
} from "@playwright/test";

import { openAssetList } from "./asset-list-filter.helper";
import { OrdersPage } from "../pages/OrdersPage";

export type Ref = { id: number; name: string };
export type Cylinder = {
  barcode: string;
  serialNumber: string;
  orderAssetStatus: string;
};
export type Line = {
  id: number;
  product: Ref;
  uom: Ref;
  qtyOrdered: string;
  qtyDelivered: string;
  deliveredCylinders?: Cylinder[];
};
export type Order = {
  id: number;
  orderNumber: string;
  orderType: string;
  status: string;
  deliveryType: string;
  customer: Ref | null;
  warehouse: Ref;
  sourceLocation: Ref | null;
  destinationLocation: Ref | null;
  orderDate: string;
  plannedDate: string | null;
  contactDetails?: string | null;
  assetSummary?: { qtyOrdered: number } | null;
  shippingAddress: { street?: string; city?: string; zip?: string } | null;
  lines: Line[];
  truck_details: { truckNumber: string; driverName: string | null } | null;
  manifest: { manifestNumber: string; pdfUrl: string } | null;
  deliveryVerification: {
    signatureImageUrl: string | null;
    deliveryImageUrls: string[];
    acceptedBy: string;
    deliveredAssetCount: number;
    deliveredBy: { firstName: string; lastName: string };
  } | null;
};
export type ListOrder = Omit<Order, "lines"> & {
  deliveryProgress: {
    qtyOrdered: number;
    qtyDelivered: number;
    qtyRemaining: number;
    lines: { orderLineId: number; qtyOrdered: number; qtyDelivered: number }[];
  };
};

export const origin = "https://bighorn-bottling.vercel.app";
export const main = (page: Page) => new OrdersPage(page).main;
export const text = (container: Locator, value: string) =>
  container.getByText(value, { exact: true }).filter({ visible: true }).first();
export const btn = (container: Locator, name: string) =>
  container.getByRole("button", { name, exact: true });
export const pretty = (value: string) =>
  value
    .toLowerCase()
    .split("_")
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(" ");
export const delivery = (order: Order) =>
  order.deliveryType === "SELF_PICKUP"
    ? order.orderType === "customer_order"
      ? "Self Pickup"
      : "Pickup"
    : order.orderType === "customer_order"
      ? "Doorstep Delivery"
      : "Delivery";
export const isGet = (response: Response, path: string) => {
  const url = new URL(response.url());
  return (
    url.origin === origin &&
    url.pathname === path &&
    response.request().method() === "GET"
  );
};

export async function listResponse(response: Response): Promise<ListOrder[]> {
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.success).toBe(true);
  expect(Array.isArray(body.data.orders)).toBe(true);
  return body.data.orders;
}

export async function openList(
  page: Page,
  onTotal?: (total: number) => void,
) {
  await openAssetList(page);
  const ordersPage = new OrdersPage(page);
  await ordersPage.openOrdersNavigation();
  const [response] = await Promise.all([
    page.waitForResponse(
      (candidate) =>
        isGet(candidate, "/api/proxy/orders") &&
        new URL(candidate.url()).searchParams.get("limit") === "20",
    ),
    ordersPage.openOrderList(),
  ]);
  await expect(ordersPage.main.getByRole("searchbox")).toBeVisible();
  if (onTotal) onTotal((await response.json()).data.pagination.total);
  return listResponse(response);
}

export async function openDetail(
  page: Page,
  number: string,
  partial = false,
) {
  let orders = await openList(page);
  const ordersPage = new OrdersPage(page);
  if (partial) {
    const applyButton = await ordersPage.openPartialDeliveredFilter();
    const [response] = await Promise.all([
      page.waitForResponse(
        (candidate) =>
          isGet(candidate, "/api/proxy/orders") &&
          new URL(candidate.url()).searchParams.get("status") ===
            "PARTIAL_DELIVERED",
      ),
      applyButton.click(),
    ]);
    orders = await listResponse(response);
    expect(orders.length, "Partial Delivered fixture required").toBeGreaterThan(
      0,
    );
    number = orders[0].orderNumber;
  } else {
    const [response] = await Promise.all([
      page.waitForResponse(
        (candidate) =>
          isGet(candidate, "/api/proxy/orders") &&
          new URL(candidate.url()).searchParams.get("search") === number,
      ),
      ordersPage.searchOrder(number),
    ]);
    orders = await listResponse(response);
  }

  const matches = orders.filter((order) => order.orderNumber === number);
  expect(matches).toHaveLength(1);
  const listed = matches[0];
  const cell = ordersPage.orderCell(number);
  await expect(cell).toHaveCount(1);
  const [response] = await Promise.all([
    page.waitForResponse((candidate) =>
      isGet(candidate, `/api/proxy/orders/${listed.id}`),
    ),
    cell.click(),
  ]);
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.success).toBe(true);
  const order = body.data as Order;
  expect(order.id).toBe(listed.id);
  expect(order.orderNumber).toBe(number);
  await expect(ordersPage.main.getByRole("searchbox")).toBeHidden();
  await expect(text(ordersPage.main, number)).toBeVisible();
  await expect(text(ordersPage.main, "Order Items")).toBeVisible();
  console.log(
    "DETAIL:",
    JSON.stringify({
      id: order.id,
      number,
      status: order.status,
      type: order.orderType,
      lines: order.lines.length,
    }),
  );
  return { m: ordersPage.main, order, listed };
}
