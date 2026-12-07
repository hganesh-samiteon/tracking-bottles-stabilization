import { test, expect } from "../../../helpers/auth.fixture";

test.use({
  authRole: "admin",
});

test("Admin - inspect Products UI actions", async ({ page }) => {
  await page.goto("/dashboard");

  await expect(page).toHaveURL(/\/dashboard/);

  await expect(
    page.getByRole("button", {
      name: "Assets",
      exact: true,
    }),
  ).toBeVisible({ timeout: 15000 });

  console.log("Admin authenticated session reused successfully.");

  await page
    .getByRole("button", {
      name: "Products",
      exact: true,
    })
    .click();

  await expect(page).toHaveURL(/view=Product/);

  // Wait until the Products API has loaded.
  await expect(page.getByRole("main")).toBeVisible();

  const buttons = await page.getByRole("button").evaluateAll((elements) =>
    elements
      .filter((element) => {
        const htmlElement = element as HTMLButtonElement;
        return htmlElement.getClientRects().length > 0;
      })
      .map((element) => ({
        text: element.textContent?.trim() ?? "",
        ariaLabel: element.getAttribute("aria-label"),
        title: element.getAttribute("title"),
        disabled: (element as HTMLButtonElement).disabled,
      })),
  );

  console.log("\n========== ADMIN PRODUCTS UI ACTIONS ==========");
  console.table(buttons);
});

