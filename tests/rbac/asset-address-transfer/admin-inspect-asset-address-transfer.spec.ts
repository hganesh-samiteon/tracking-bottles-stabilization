import { test, expect } from "../../../helpers/auth.fixture";

test.use({
  authRole: "admin",
});

test("Admin - inspect Asset Address Transfer", async ({ page }) => {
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
    endpoint: string;
    status: number;
  }[] = [];

  page.on("response", (response) => {
    if (response.url().includes("/api/proxy/")) {
      const url = new URL(response.url());

      requests.push({
        method: response.request().method(),
        endpoint: url.pathname + url.search,
        status: response.status(),
      });
    }
  });

  // Open Customers
  await page
    .getByRole("button", {
      name: "Customers",
      exact: true,
    })
    .click();

  // Open Asset Address Transfer
  await page
    .getByRole("button", {
      name: "Asset Address Transfer",
      exact: true,
    })
    .click();

  // Allow the screen's initial requests to settle
  await page.waitForLoadState("networkidle");

  console.log("\n========== ASSET ADDRESS TRANSFER ==========");
  console.log("Current URL:", page.url());

  console.log("\n========== API REQUESTS ==========");
  console.table(requests);

  const buttons = await page.getByRole("button").evaluateAll((elements) =>
    elements
      .filter((element) => element.getClientRects().length > 0)
      .map((element) => ({
        text: element.textContent?.trim() ?? "",
        ariaLabel: element.getAttribute("aria-label"),
        disabled: (element as HTMLButtonElement).disabled,
      })),
  );

  console.log("\n========== UI BUTTONS ==========");
  console.table(buttons);

  const inputs = await page
    .locator("input, select, textarea")
    .evaluateAll((elements) =>
      elements.map((element) => ({
        tag: element.tagName,
        placeholder: element.getAttribute("placeholder"),
        name: element.getAttribute("name"),
        type: element.getAttribute("type"),
      })),
    );

  console.log("\n========== FORM FIELDS ==========");
  console.table(inputs);
});

