import { test, expect } from "../../helpers/auth.fixture";

test.use({
  authRole: "branchManager",
});

// Inspection test: Records dashboard headings, links, buttons, and visible text.
/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Branch Manager
 * Module: Dashboard
 * Objective: Verify Inspect Branch Manager dashboard using the explicit actions and assertions in this test.
 * Steps: Follow the Inspect Branch Manager dashboard flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test(
  "Inspect Branch Manager dashboard",
  {
    tag: ["@functional", "@regression", "@smoke", "@branch-manager", "@ui"],
  },
  async ({ page }) => {
  await page.goto("/dashboard");

  await expect(page).toHaveURL(/\/dashboard/);

  await expect(
    page.getByRole("button", {
      name: "Assets",
      exact: true,
    }),
  ).toBeVisible({ timeout: 15000 });

  console.log(
    "Branch Manager authenticated session reused successfully.",
  );

  console.log("\n========== DASHBOARD HEADINGS ==========");

  const headings = await page.getByRole("heading").allTextContents();
  console.log(headings);

  console.log("\n========== DASHBOARD LINKS ==========");

  const links = await page.getByRole("link").allTextContents();
  console.log(links);

  console.log("\n========== DASHBOARD BUTTONS ==========");

  const buttons = await page.getByRole("button").allTextContents();
  console.log(buttons);

  console.log("\n========== VISIBLE PAGE TEXT ==========");

  console.log((await page.locator("body").innerText()).slice(0, 4000));
  },
);
