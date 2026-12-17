import { expect, type Page, type Locator } from "@playwright/test";

import { protectAssetEditRequests } from "./asset-edit.helper";
import { choose, main, rows } from "./users.shared.helper";
import type { User } from "./users.shared.helper";

export * from "./users.shared.helper";

export type Write = Awaited<ReturnType<typeof protectAssetEditRequests>>[number];

export const relevant = (writes: Write[]) =>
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
  action: (writes: Write[]) => Promise<void>,
  expected = 0,
) {
  const writes = await protectAssetEditRequests(page);
  try {
    await action(writes);
  } finally {
    const actual = relevant(writes);
    console.log(
      "BLOCKED NON-TELEMETRY REQUESTS:",
      JSON.stringify(
        actual.map(({ method, endpoint }) => ({ method, endpoint })),
      ),
    );
    expect.soft(actual.length).toBe(expected);
  }
}

export const btn = (dialog: Locator, label: string) =>
  dialog.getByRole("button", { name: label, exact: true });

export const field = (dialog: Locator, label: string) =>
  dialog.getByRole("textbox", { name: label, exact: true });

export async function add(page: Page) {
  await btn(main(page), "Add User").click();
  const dialog = page.getByRole("dialog", {
    name: "Add New User",
    exact: true,
  });
  await expect(dialog).toBeVisible();
  return dialog;
}

export async function cancel(dialog: Locator) {
  await btn(dialog, "Cancel").click();
  await expect(dialog).toBeHidden();
}

export async function edit(page: Page, user: User) {
  const row = rows(page).filter({
    has: page.getByRole("cell", { name: user.email, exact: true }),
  });
  await expect(row).toHaveCount(1);
  await row
    .getByRole("button")
    .filter({ has: page.locator("svg.lucide-pencil") })
    .click();
  const dialog = page.getByRole("dialog").filter({ visible: true });
  await expect(dialog).toHaveCount(1);
  await expect(dialog).toBeVisible();
  await expect(field(dialog, "First Name *")).toHaveValue(user.firstName);
  console.log(
    "EDIT FORM CONTROLS:",
    await dialog
      .locator("input,button,[role=combobox]")
      .filter({ visible: true })
      .evaluateAll((elements) =>
        elements.map((element) => ({
          tag: element.tagName,
          id: element.id,
          type: element.getAttribute("type"),
          label: element.getAttribute("aria-label"),
          disabled: element.hasAttribute("disabled"),
          readonly: element.hasAttribute("readonly"),
        })),
      ),
  );
  return dialog;
}

export const synthetic = () => ({
  firstName: "Automation",
  lastName: "User",
  email: `automation-${Date.now()}@example.com`,
});

export async function fillIdentity(
  dialog: Locator,
  user: ReturnType<typeof synthetic>,
) {
  await field(dialog, "First Name *").fill(user.firstName);
  await field(dialog, "Last Name *").fill(user.lastName);
  await field(dialog, "Email *").fill(user.email);
}

export async function role(page: Page, dialog: Locator) {
  await choose(page, dialog.getByRole("combobox").nth(0), "Branch manager");
}

export async function warehouse(
  page: Page,
  dialog: Locator,
  label: string,
) {
  await btn(dialog, "Select warehouses").click();
  const check = page
    .getByRole("checkbox", { name: label, exact: true })
    .filter({ visible: true });
  const option = page
    .getByRole("option", { name: label, exact: true })
    .filter({ visible: true });
  const scoped = dialog
    .getByText(label, { exact: true })
    .filter({ visible: true });
  const nested = page
    .getByRole("dialog")
    .filter({ visible: true })
    .last()
    .getByText(label, { exact: true })
    .filter({ visible: true });
  await expect
    .poll(
      async () =>
        (await check.count()) +
        (await option.count()) +
        (await scoped.count()) +
        (await nested.count()),
      { timeout: 8000 },
    )
    .toBeGreaterThan(0);
  if ((await check.count()) === 1) await check.click();
  else if ((await option.count()) === 1) await option.click();
  else if ((await scoped.count()) === 1) await scoped.click();
  else {
    await expect(nested).toHaveCount(1);
    await nested.click();
  }
  await dialog
    .getByRole("heading", { name: "Add New User", exact: true })
    .click();
  await expect(dialog).toContainText(label);
}

export async function reject(dialog: Locator, writes: Write[]) {
  await btn(dialog, "Create User").click();
  // Allow client validation and any attempted asynchronous request to settle.
  await dialog.page().waitForTimeout(700);
  expect(
    relevant(writes).length,
    "Invalid form must not issue a mutation",
  ).toBe(0);
  await expect(dialog).toBeVisible();
}

export async function blocked(
  page: Page,
  writes: Write[],
  method: string,
  path: string,
) {
  await expect.poll(() => relevant(writes).length, { timeout: 10000 }).toBe(1);
  const write = relevant(writes)[0];
  expect(write.origin).toBe(new URL(page.url()).origin);
  expect(write.endpoint).toBe(path);
  expect(write.method).toBe(method);
  expect(write.payload).toBeTruthy();
  return write.payload as Record<string, unknown>;
}
