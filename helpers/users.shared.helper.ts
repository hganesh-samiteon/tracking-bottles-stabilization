import { expect, type Page, type Locator } from "@playwright/test";

import { openAssetList } from "./asset-list-filter.helper";

export type User = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  roleDetails?: { code: string; name: string; description: string | null };
  roleId: number;
  status: string;
  warehouses: { id: number; name: string; isPrimary: boolean }[];
};

export type Data = {
  users: User[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  displayCounts: {
    totalUsers: number;
    activeUsers: number;
    inactiveUsers: number;
    rolesCount: number;
  };
};

export const endpoint = "/api/proxy/users";
export const main = (page: Page) => page.getByRole("main");
export const table = (page: Page) =>
  main(page).getByRole("table").filter({ visible: true });
export const rows = (page: Page) =>
  table(page)
    .locator("tbody tr")
    .filter({ has: page.locator("td:nth-child(6)") });
export const search = (page: Page) => main(page).getByRole("searchbox");
export const headers = [
  "Full Name",
  "Email",
  "Role",
  "Status",
  "Primary Warehouse",
  "Action",
];
export const title = (value: string) =>
  value.toLowerCase().replace(/\b\w/g, (character) => character.toUpperCase());
export const name = (user: User) =>
  `${user.firstName} ${user.lastName}`.trim();
export const cells = (user: User) => [
  name(user),
  user.email,
  title(user.role),
  title(user.status),
  user.warehouses.find((warehouse) => warehouse.isPrimary)?.name || "—",
];

export async function capture(
  page: Page,
  action: () => Promise<unknown>,
  limit = 20,
): Promise<Data> {
  const pending = page.waitForResponse(
    (response) => {
      const url = new URL(response.url());
      return (
        response.request().method() === "GET" &&
        url.origin === new URL(page.url()).origin &&
        url.pathname === endpoint &&
        url.searchParams.get("page") === "1" &&
        url.searchParams.get("limit") === String(limit)
      );
    },
    { timeout: 20000 },
  );
  const [response] = await Promise.all([pending, action()]);
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.success).toBe(true);
  console.log("USERS API PAGINATION:", JSON.stringify(body.data.pagination));
  return body.data as Data;
}

export async function validate(page: Page, users: User[]) {
  await expect(rows(page)).toHaveCount(users.length);
  await expect
    .poll(
      () =>
        rows(page).evaluateAll((tableRows) =>
          tableRows.map((row) =>
            Array.from(row.querySelectorAll("td"))
              .slice(0, 5)
              .map((cell) => (cell.textContent || "").trim()),
          ),
        ),
      { timeout: 10000 },
    )
    .toEqual(users.map(cells));
}

export async function resultCount(page: Page, total: number) {
  await expect
    .poll(
      async () =>
        (await main(page).ariaSnapshot({ timeout: 3000 })).replace(/,/g, ""),
      { timeout: 10000 },
    )
    .toMatch(new RegExp(`Results\\s+${total}\\s+users?\\b`, "i"));
}

export async function open(page: Page) {
  await openAssetList(page);
  const sidebar = page.getByRole("complementary");
  const data = await capture(page, async () => {
    await sidebar
      .getByRole("button", { name: "User Management", exact: true })
      .click();
    const users = sidebar.getByRole("button", {
      name: "Users",
      exact: true,
    });
    await expect(users).toBeVisible();
    if (new URL(page.url()).searchParams.get("view") !== "Users") {
      await users.click();
    }
  });
  await expect(search(page)).toBeVisible();
  expect(data.users.length).toBeGreaterThan(0);
  await validate(page, data.users);
  return data;
}

export function full(data: Data) {
  expect(
    data.users.length,
    "Current tests require the entire visible user fixture on one page",
  ).toBe(data.pagination.total);
  return data.users;
}

export async function query(page: Page, term: string, expected: User[]) {
  await search(page).fill(term);
  await expect(search(page)).toHaveValue(term);
  await validate(page, expected);
  await resultCount(page, expected.length);
  console.log("SEARCH MATCHES:", expected.length);
}

export async function filter(page: Page) {
  await main(page)
    .getByRole("button", { name: /^Filters\b/i })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Filter Users",
    exact: true,
  });
  await expect(dialog).toBeVisible();
  return dialog;
}

export async function choose(
  page: Page,
  control: Locator,
  label: string,
) {
  await expect(control).toBeEnabled({ timeout: 10000 });
  await control.click();
  const option = page
    .getByRole("option", { name: label, exact: true })
    .filter({ visible: true });
  await expect(option).toBeVisible();
  await option.click();
}

export async function apply(dialog: Locator) {
  await dialog
    .getByRole("button", { name: "Apply Filters", exact: true })
    .click();
  await expect(dialog).toBeHidden();
}

export async function summary(page: Page, label: string, value: number) {
  await expect
    .poll(
      async () => {
        const lines = (await main(page).ariaSnapshot({ timeout: 3000 }))
          .split("\n")
          .map((line) => line.trim());
        return lines.some(
          (line, index) =>
            line === `- paragraph: ${label}` &&
            [`- paragraph: ${value}`, `- paragraph: "${value}"`].includes(
              lines[index + 1] || "",
            ),
        );
      },
      { timeout: 10000, message: `Summary ${label}` },
    )
    .toBe(true);
}
