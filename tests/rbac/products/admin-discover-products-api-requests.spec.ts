import { test, expect } from "../../../helpers/auth.fixture";

test.use({
  authRole: "admin",
});

test("Admin - discover Products API requests", async ({ page }) => {
  await page.goto("/dashboard");

  await expect(page).toHaveURL(/\/dashboard/);

  await expect(
    page.getByRole("button", {
      name: "Assets",
      exact: true,
    }),
  ).toBeVisible({ timeout: 15000 });

  console.log("Admin authenticated session reused successfully.");

  const requests: {
    method: string;
    url: string;
    status: number;
  }[] = [];

  page.on("response", (response) => {
    const request = response.request();

    if (response.url().includes("/api/proxy/")) {
      requests.push({
        method: request.method(),
        url: response.url(),
        status: response.status(),
      });
    }
  });

  await page
    .getByRole("button", {
      name: "Products",
      exact: true,
    })
    .click();

  await expect(page).toHaveURL(/view=Product/);

  await page.waitForTimeout(2000);

  console.log("\n========== PRODUCTS API REQUESTS ==========");
  console.table(requests);
});

