import { test, expect } from "../../helpers/auth.fixture";

test.use({
  authRole: "branchManager",
});

// Inspection test: Records dashboard headings, links, buttons, and visible text.
test("Inspect Branch Manager dashboard", async ({ page }) => {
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
});
