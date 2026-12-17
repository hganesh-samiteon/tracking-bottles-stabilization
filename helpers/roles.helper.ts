import { expect, type Page } from "@playwright/test";
import { openAssetList } from "./asset-list-filter.helper";
import { protectAssetEditRequests } from "./asset-edit.helper";

export type Role = {
  id: number;
  name: string;
  code: string;
  level: number;
  status: string;
  description: string | null;
};
export type Module = { id: number; name: string; code: string };
export type Write = Awaited<ReturnType<typeof protectAssetEditRequests>>[number];
export const relevant = (w: Write[]) =>
  w.filter(
    (x) =>
      !(
        x.origin === "https://events.mapbox.com" &&
        x.endpoint === "/events/v2" &&
        x.method === "POST"
      ),
  );
export const main = (p: Page) => p.getByRole("main");
export const button = (p: Page, name: string) =>
  main(p).getByRole("button", { name, exact: true });
export const rows = (p: Page) =>
  main(p).getByRole("table").filter({ visible: true }).locator("tbody tr");
export const title = (s: string) =>
  s
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
export const field = (p: Page, id: string) => main(p).locator("#role-" + id);
export const boxes = (p: Page) => main(p).getByRole("checkbox");
export const moduleRow = (p: Page, name: string) =>
  rows(p).filter({ has: p.getByRole("cell", { name, exact: true }) });
export async function safe(p: Page, fn: (w: Write[]) => Promise<void>, expected = 0) {
  const writes = await protectAssetEditRequests(p);
  try {
    await fn(writes);
  } finally {
    const actual = relevant(writes);
    console.log("BLOCKED WRITES:", JSON.stringify(actual));
    expect.soft(actual.length).toBe(expected);
  }
}
export async function open(p: Page) {
  await openAssetList(p);
  const wait = (path: string, query?: string) =>
    p.waitForResponse(
      (r) => {
        const u = new URL(r.url());
        return (
          r.request().method() === "GET" &&
          u.origin === new URL(p.url()).origin &&
          u.pathname === path &&
          (query === undefined ||
            u.searchParams.get("includeInactive") === query)
        );
      },
      { timeout: 25000 },
    );
  const roles = wait("/api/proxy/roles", "true");
  const modules = wait("/api/proxy/modules");
  const sidebar = p.getByRole("complementary");
  await sidebar
    .getByRole("button", { name: "User Management", exact: true })
    .click();
  await sidebar.getByRole("button", { name: "Roles", exact: true }).click();
  const [r, m] = await Promise.all([roles, modules]);
  expect(r.status()).toBe(200);
  expect(m.status()).toBe(200);
  const rb = await r.json(),
    mb = await m.json();
  expect(rb.success).toBe(true);
  expect(mb.success).toBe(true);
  const data = rb.data as Role[],
    mods = mb.data as Module[];
  expect(data.length).toBeGreaterThan(0);
  await expect(rows(p)).toHaveCount(data.length);
  console.log("ROLE COUNT:", data.length, "MODULE COUNT:", mods.length);
  return { data, mods };
}
export async function add(p: Page) {
  await button(p, "Add Role").click();
  await expect(field(p, "name")).toBeVisible();
  await expect(button(p, "Create Role")).toBeVisible();
  await expect(
    main(p).getByRole("columnheader", { name: "Module", exact: true }),
  ).toBeVisible();
}
export async function fill(p: Page, level = "81") {
  const name = "Automation Role " + Date.now();
  await field(p, "name").fill(name);
  await field(p, "level").fill(level);
  return name;
}
export async function cancel(p: Page) {
  await button(p, "Cancel").click();
  await expect(button(p, "Add Role")).toBeVisible();
  await expect(field(p, "name")).toHaveCount(0);
}
export async function reject(p: Page, w: Write[], label: string) {
  const submit = button(p, "Create Role");
  if (await submit.isEnabled()) await submit.click({ timeout: 10000 });
  await p.waitForTimeout(700);
  console.log(
    "VALIDATION:",
    label,
    (await main(p).ariaSnapshot({ timeout: 3000 }))
      .split("\n")
      .filter((x) => /required|greater|invalid|must|error/i.test(x))
      .slice(0, 12)
      .join("\n"),
  );
  expect(relevant(w)).toHaveLength(0);
  await expect(field(p, "name")).toBeVisible();
}
export async function submit(p: Page, w: Write[], name: string, level: number) {
  await button(p, "Create Role").click({ timeout: 10000 });
  await expect.poll(() => relevant(w).length, { timeout: 10000 }).toBe(1);
  const a = relevant(w)[0];
  expect(a.method).toBe("POST");
  expect(a.endpoint).toBe("/api/proxy/roles");
  expect(a.payload).toMatchObject({ name, level });
  console.log("CREATE ROLE PAYLOAD:", JSON.stringify(a.payload));
  return a.payload as Record<string, unknown>;
}
