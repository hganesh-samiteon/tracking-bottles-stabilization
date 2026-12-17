import { test, expect} from "@playwright/test";
import { main, safe, capture, validate, open} from "../../helpers/user-list.helper";

test.use({ serviceWorkers: "block" });
test.setTimeout(90000);

/**
 * Test ID: USR-11
 * Role: Admin
 * Module: Users
 * Objective: Verify USR-11 - Pagination options and boundaries using the explicit actions and assertions in this test.
 * Steps: Follow the USR-11 - Pagination options and boundaries flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - USR-11 - Pagination options and boundaries", async ({
  page: p,
}) =>
  safe(p, async () => {
    const d = await open(p);
    expect(d.pagination.totalPages).toBe(1);
    const c = main(p).getByRole("combobox").filter({ visible: true });
    const arrows = main(p)
      .getByRole("button")
      .filter({
        has: p.locator("svg.lucide-chevron-left, svg.lucide-chevron-right"),
      });
    await expect(arrows).toHaveCount(4);
    for (const b of await arrows.all()) await expect(b).toBeDisabled();
    await c.click();
    await expect(p.getByRole("option").filter({ visible: true })).toHaveText([
      "10",
      "20",
      "50",
      "100",
    ]);
    await p.keyboard.press("Escape");
    for (const n of [10, 50, 100, 20]) {
      await c.click();
      const option = p
        .getByRole("option", { name: String(n), exact: true })
        .filter({ visible: true });
      await expect(option).toBeVisible();
      const data = await capture(p, () => option.click(), n);
      expect(data.pagination.limit).toBe(n);
      expect(data.pagination.total).toBe(d.pagination.total);
      await validate(p, data.users);
      await expect
        .poll(async () =>
          (await main(p).ariaSnapshot({ timeout: 3000 })).replace(/,/g, ""),
        )
        .toContain(
          `1–${Math.min(n, data.pagination.total)} of ${data.pagination.total}`,
        );
    }
  }));
