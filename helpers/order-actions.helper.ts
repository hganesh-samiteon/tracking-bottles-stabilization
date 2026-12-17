import { expect, type Page, type Locator } from "@playwright/test";

import { protectAssetEditRequests } from "./asset-edit.helper";
import {
  btn,
  openDetail,
  origin,
  text,
  type Order,
} from "./orders.shared.helper";

export * from "./orders.shared.helper";

export type Write = Awaited<ReturnType<typeof protectAssetEditRequests>>[number];

export const businessWrites = (writes: Write[]) =>
  writes.filter(
    (write) =>
      !(
        write.origin === "https://events.mapbox.com" &&
        write.endpoint === "/events/v2" &&
        write.method === "POST"
      ),
  );

export async function safe(
  page: Page,
  run: (writes: Write[]) => Promise<void>,
  expectedWrites = 0,
) {
  const writes = await protectAssetEditRequests(page);
  try {
    await run(writes);
  } catch (error) {
    console.log(
      "FAILURE SCREEN:",
      await page
        .locator("body")
        .ariaSnapshot()
        .catch(() => ""),
    );
    throw error;
  } finally {
    const actual = businessWrites(writes);
    console.log("BLOCKED MAPBOX TELEMETRY:", writes.length - actual.length);
    console.log("BLOCKED APPLICATION WRITES:", JSON.stringify(actual, null, 2));
    expect.soft(actual).toHaveLength(expectedWrites);
  }
}

export async function edit(
  page: Page,
  number = "S201752",
  partial = false,
) {
  const { m, order } = await openDetail(page, number, partial);
  await btn(m, "Edit Order").click();
  await expect
    .poll(() => new URL(page.url()).searchParams.get("scheduleOrderNo"))
    .toBe(String(order.id));
  await expect(
    m.getByRole("heading", {
      name: `Edit Order ${order.orderNumber}`,
      exact: true,
    }),
  ).toBeVisible({ timeout: 25000 });
  await expect(text(m, "Scheduling Details")).toBeVisible();
  return { m, order };
}

export async function pickup(page: Page, container: Locator) {
  const combo = container.getByRole("combobox").filter({ visible: true });
  await expect(combo).toHaveCount(1);
  await combo.click();
  await page.getByRole("option", { name: "Self Pickup", exact: true }).click();
  await expect(combo).toContainText("Self Pickup");
}

export async function calendar(page: Page, container: Locator) {
  await btn(container, "Pick a date").click();
  const grid = page.getByRole("grid").filter({ visible: true });
  await expect(grid).toHaveCount(1);
  await expect(grid).toBeVisible();
  return grid;
}

export async function selectToday(page: Page, container: Locator) {
  const grid = await calendar(page, container);
  const today = grid.getByRole("button", { name: /^Today,/ });
  await expect(today).toHaveCount(1);
  await expect(today).toBeEnabled();
  const selectedDate =
    (await today.getAttribute("aria-label")) ?? (await today.innerText());
  console.log("SELECTED PLANNED DATE:", selectedDate);
  await today.click();
  await expect(grid).toBeHidden();
  await expect(btn(container, "Pick a date")).toBeHidden();
  await expect(btn(container, "Update Scheduling Details")).toBeEnabled();
}

export async function contact(container: Locator) {
  await btn(container, "Edit Point of Contact").click();
  const input = container.getByPlaceholder("Enter Point of Contact", {
    exact: true,
  });
  await expect(input).toBeVisible();
  return input;
}

export async function failure(page: Page) {
  const { m, order } = await openDetail(page, "HOU/INT/00611");
  expect(order.status).toBe("OUT_FOR_DELIVERY");
  await btn(m, "Mark Delivery Failed").click();
  const dialog = page.getByRole("dialog", {
    name: "Mark Delivery Failed",
    exact: true,
  });
  await expect(dialog).toBeVisible();
  const input = dialog.getByRole("textbox");
  const save = btn(dialog, "Mark Delivery Failed");
  return { d: dialog, input, save, order };
}

export async function capture(
  writes: Write[],
  action: () => Promise<void>,
  order: Order,
  expectedValue?: string,
) {
  const before = businessWrites(writes).length;
  await action();
  await expect
    .poll(() => businessWrites(writes).length, { timeout: 10000 })
    .toBe(before + 1);
  const write = businessWrites(writes)[before];
  expect(write.origin).toBe(origin);
  expect(["POST", "PATCH", "PUT"]).toContain(write.method);
  expect(write.endpoint).toMatch(/^\/api\/proxy\/orders(?:\/|$)/);
  const payload = JSON.stringify(write.payload) ?? "";
  expect(
    write.endpoint.split("/").includes(String(order.id)) ||
      payload.includes(String(order.id)),
    "Request must identify selected order",
  ).toBe(true);
  if (expectedValue !== undefined) expect(payload).toContain(expectedValue);
  console.log("INTERCEPTED CONTRACT:", JSON.stringify(write));
  return write;
}

export { protectAssetEditRequests };
