import { test, expect } from "../../../helpers/auth.fixture";

test.use({
  authRole: "admin",
});

test("Admin - inspect Trucks UI and API", async ({ page }) => {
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

  const trucksResponsePromise = page.waitForResponse(
    (response) =>
      response.url().includes("/api/proxy/trucks") &&
      response.request().method() === "GET",
  );

  await page
    .getByRole("button", {
      name: "Trucks",
      exact: true,
    })
    .click();

  const response = await trucksResponsePromise;

  console.log("\n========== TRUCKS API ==========");
  console.table(requests);

  console.log("\n========== TRUCKS UI ==========");

  const buttons = await page.getByRole("button").evaluateAll((elements) =>
    elements
      .filter((element) => element.getClientRects().length > 0)
      .map((element) => ({
        text: element.textContent?.trim() ?? "",
        ariaLabel: element.getAttribute("aria-label"),
        disabled: (element as HTMLButtonElement).disabled,
      })),
  );

  console.table(buttons);

  const table = page.getByRole("table");

  if (await table.count()) {
    console.log(
      "Table headers:",
      await table.getByRole("columnheader").allTextContents(),
    );

    console.log("Visible rows:", await table.locator("tbody tr").count());
  }

  console.log("Trucks API status:", response.status());
});

const truckRoleCases = [
  {
    role: "Admin",
    email: process.env.ADMIN_EMAIL!,
    password: process.env.ADMIN_PASSWORD!,
    canCreate: true,
  },
  {
    role: "Branch Manager",
    email: process.env.BRANCH_MANAGER_EMAIL!,
    password: process.env.BRANCH_MANAGER_PASSWORD!,
    canCreate: true,
  },
  {
    role: "Driver",
    email: process.env.DRIVER_EMAIL!,
    password: process.env.DRIVER_PASSWORD!,
    canCreate: false,
  },
];

