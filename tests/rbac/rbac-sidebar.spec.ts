import { test, expect } from "@playwright/test";
import { LoginPage } from "../../pages/LoginPage";
import { completeDriverTruckSelection } from "../../helpers/driver-session.helper";

const roles = [
  {
    role: "SuperAdmin",
    email: process.env.SUPER_ADMIN_EMAIL!,
    password: process.env.SUPER_ADMIN_PASSWORD!,
  },
  {
    role: "Branch Manager",
    email: process.env.BRANCH_MANAGER_EMAIL!,
    password: process.env.BRANCH_MANAGER_PASSWORD!,
  },
  {
    role: "Admin",
    email: process.env.ADMIN_EMAIL!,
    password: process.env.ADMIN_PASSWORD!,
  },
  {
    role: "Driver",
    email: process.env.DRIVER_EMAIL!,
    password: process.env.DRIVER_PASSWORD!,
  },
];

for (const user of roles) {
  // Parameterized sidebar test: Logs in for this configured role and records visible, navigable sidebar menu items.
/**
 * Test ID: Each scenario's original ID appears in its generated title and source data
 * Role: Parameterized; each case uses the role stated by its scenario data (SuperAdmin, Branch Manager, Admin, Driver)
 * Module: RBAC
 * Objective: Exercise each generated case using its scenario data while preserving the original ID, role, inputs, and assertions.
 * Steps: Apply each scenario data record's role, identifier, description, and inputs to the shared test flow.
 * Expected Result: Each generated case satisfies the assertions for its declared scenario data; an intercepted request does not imply persistence.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
  test(`${user.role} - inspect sidebar navigation`, async ({ page }) => {
    const loginPage = new LoginPage(page);

    await loginPage.navigate();
    await loginPage.login(user.email, user.password);

    await expect(page).toHaveURL(/\/dashboard/);
    if (user.role === "Driver") {
      await completeDriverTruckSelection(page);
    }

    await page.waitForTimeout(3000);

    const menuItems = [
      "Dashboard",
      "Orders",
      "Assets",
      "Returns",
      "Products",
      "Customers",
      "Vendors",
      "Trucks",
      "User Management",
      "Warehouses",
      "Rental Rates",
      "Reports",
    ];

    const routes = [];

    for (const item of menuItems) {
      const button = page.getByRole("button", {
        name: item,
        exact: true,
      });

      if ((await button.count()) === 0) {
        console.log(`${item}: NOT VISIBLE`);
        continue;
      }

      await button.click();
      await page.waitForTimeout(1000);

      routes.push({
        menu: item,
        url: page.url(),
      });
    }

    console.log(`\n========== ${user.role} ROUTES ==========`);

    console.table(routes);
  });
}

// Restricted-route test: Signs in as a driver and inspects direct URL access to user, warehouse, rental-rate, and report screens.
/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Driver
 * Module: RBAC
 * Objective: Verify inspect direct access to restricted screens using the explicit actions and assertions in this test.
 * Steps: Follow the inspect direct access to restricted screens flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Driver - inspect direct access to restricted screens", async ({
  page,
}) => {
  const loginPage = new LoginPage(page);

  await loginPage.navigate();

  await loginPage.login(
    process.env.DRIVER_EMAIL!,
    process.env.DRIVER_PASSWORD!,
  );

  await expect(page).toHaveURL(/\/dashboard/);
  await completeDriverTruckSelection(page);

  const restrictedRoutes = [
    {
      screen: "User Management",
      url: "/dashboard?view=Users&section=User+Management",
    },
    {
      screen: "Warehouses",
      url: "/dashboard?view=Warehouses",
    },
    {
      screen: "Rental Rates",
      url: "/dashboard?view=Asset+Type+Rental+Rates&section=Rental+Rates",
    },
    {
      screen: "Reports",
      url: "/dashboard?view=Asset+Reports&section=Reports",
    },
  ];

  const results = [];

  for (const route of restrictedRoutes) {
    await page.goto(route.url);
    await page.waitForTimeout(1500);

    const pageText = await page.locator("body").innerText();

    results.push({
      screen: route.screen,
      finalUrl: page.url(),
      pageContent: pageText.slice(0, 500),
    });
  }

  console.log("\n========== DRIVER DIRECT ACCESS RESULTS ==========");

  for (const result of results) {
    console.log(`\nScreen: ${result.screen}`);
    console.log(`URL: ${result.finalUrl}`);
    console.log(`Page content:\n${result.pageContent}`);
  }
});

// Restricted-route test: Signs in as a branch manager and inspects direct URL access to the Reports screen.
/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Branch Manager
 * Module: RBAC
 * Objective: Verify inspect direct access to Reports using the explicit actions and assertions in this test.
 * Steps: Follow the inspect direct access to Reports flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Branch Manager - inspect direct access to Reports", async ({ page }) => {
  const loginPage = new LoginPage(page);

  await loginPage.navigate();

  await loginPage.login(
    process.env.BRANCH_MANAGER_EMAIL!,
    process.env.BRANCH_MANAGER_PASSWORD!,
  );

  await expect(page).toHaveURL(/\/dashboard/);

  await page.goto("/dashboard?view=Asset+Reports&section=Reports");

  await page.waitForTimeout(2000);

  console.log("\n========== BRANCH MANAGER REPORTS ACCESS ==========");
  console.log("Final URL:", page.url());
  console.log(
    "Page content:",
    (await page.locator("body").innerText()).slice(0, 1000),
  );
});
