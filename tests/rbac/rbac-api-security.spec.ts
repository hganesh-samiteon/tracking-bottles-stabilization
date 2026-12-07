import { test, expect } from "@playwright/test";
import { LoginPage } from "../../pages/LoginPage";

// API security test: Logs in as a driver and inspects protected user, role, and dashboard API responses.
test("Driver - inspect protected API endpoints", async ({ page }) => {
  const loginPage = new LoginPage(page);

  await loginPage.navigate();

  await loginPage.login(
    process.env.DRIVER_EMAIL!,
    process.env.DRIVER_PASSWORD!,
  );

  await expect(page).toHaveURL(/\/dashboard/);

  const apiResults = await page.evaluate(async () => {
    const token = localStorage.getItem("access_token");

    if (!token) {
      throw new Error("Access token not found");
    }

    const endpoints = [
      "/api/proxy/users?page=1&limit=20",
      "/api/proxy/roles",
      "/api/proxy/reports/dashboard/summary",
    ];

    const results = [];

    for (const endpoint of endpoints) {
      const response = await fetch(endpoint, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      results.push({
        endpoint,
        status: response.status,
        statusText: response.statusText,
        body: await response
          .clone()
          .json()
          .catch(() => null),
      });
    }

    return results;
  });

  console.log("\n========== DRIVER API SECURITY ==========");
  console.log(JSON.stringify(apiResults, null, 2));
});

// API discovery test: Signs in as an admin and records report-related GET API requests triggered by the Reports screen.
test("Admin - discover Reports API endpoints", async ({ page }) => {
  const loginPage = new LoginPage(page);

  await loginPage.navigate();

  await loginPage.login(process.env.ADMIN_EMAIL!, process.env.ADMIN_PASSWORD!);

  await expect(page).toHaveURL(/\/dashboard/);

  const apiRequests: string[] = [];

  page.on("request", (request) => {
    if (request.url().includes("/api/proxy/") && request.method() === "GET") {
      apiRequests.push(request.url());
    }
  });

  await page
    .getByRole("button", {
      name: "Reports",
      exact: true,
    })
    .click();

  await page.waitForTimeout(4000);

  console.log("\n========== ADMIN REPORTS API ENDPOINTS ==========");

  console.log([...new Set(apiRequests)].join("\n"));
});

// API access test: Signs in as a driver and inspects report, warehouse, asset-type, and product endpoint responses.
test("Driver - inspect Reports-related API access", async ({ page }) => {
  const loginPage = new LoginPage(page);

  await loginPage.navigate();

  await loginPage.login(
    process.env.DRIVER_EMAIL!,
    process.env.DRIVER_PASSWORD!,
  );

  await expect(page).toHaveURL(/\/dashboard/);

  const results = await page.evaluate(async () => {
    const token = localStorage.getItem("access_token");

    if (!token) {
      throw new Error("Access token not found");
    }

    const endpoints = [
      "/api/proxy/reports/dashboard/summary?warehouseIds=7%2C6%2C5%2C4%2C3%2C2%2C1",
      "/api/proxy/reports/asset-inventory?page=1&limit=20",
      "/api/proxy/warehouses?limit=100",
      "/api/proxy/asset-types?limit=100",
      "/api/proxy/products?page=1&limit=100",
    ];

    const results = [];

    for (const endpoint of endpoints) {
      const response = await fetch(endpoint, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const body = await response.json().catch(() => null);

      const data = body?.data;

      results.push({
        endpoint,
        status: response.status,
        message: body?.message ?? "No error message",
        success: body?.success ?? null,

        data: endpoint.includes("/dashboard/summary")
          ? {
              warehouseIds: data?.warehouseIds,
              statuses: data?.statuses,
              assetTrends: data?.assetTrends,
              fillStatus: data?.fillStatus,
              fillStatusByProduct: data?.fillStatusByProduct,
            }
          : endpoint.includes("/warehouses")
            ? data
            : undefined,
      });
    }

    return results;
  });

  console.log("\n========== DRIVER REPORTS API ACCESS ==========");
  console.log(JSON.stringify(results, null, 2));
});

// Scope inspection test: Signs in as a driver and compares the current user's warehouse assignments with the warehouses API.
test("Driver - inspect assigned warehouse", async ({ page }) => {
  const loginPage = new LoginPage(page);

  await loginPage.navigate();

  await loginPage.login(
    process.env.DRIVER_EMAIL!,
    process.env.DRIVER_PASSWORD!,
  );

  await expect(page).toHaveURL(/\/dashboard/);

  const result = await page.evaluate(async () => {
    const token = localStorage.getItem("access_token");

    if (!token) {
      throw new Error("Access token not found");
    }

    const headers = {
      Authorization: `Bearer ${token}`,
    };

    const [userResponse, warehouseResponse] = await Promise.all([
      fetch("/api/proxy/auth/me", { headers }),
      fetch("/api/proxy/warehouses?limit=100", { headers }),
    ]);

    const user = await userResponse.json();
    const warehouseData = await warehouseResponse.json();

    return {
      userStatus: userResponse.status,
      currentUser: user.data,

      warehouseStatus: warehouseResponse.status,
      warehouses: warehouseData.data?.warehouses?.map((warehouse: any) => ({
        id: warehouse.id,
        name: warehouse.name,
        code: warehouse.code,
      })),
    };
  });

  console.log("\n========== DRIVER WAREHOUSE SCOPE ==========");
  console.log(JSON.stringify(result, null, 2));
});

// Warehouse filtering test: Compares driver dashboard API responses with no filter, one warehouse, and all warehouses.
test("Driver - verify dashboard warehouse filtering", async ({ page }) => {
  const loginPage = new LoginPage(page);

  await loginPage.navigate();

  await loginPage.login(
    process.env.DRIVER_EMAIL!,
    process.env.DRIVER_PASSWORD!,
  );

  await expect(page).toHaveURL(/\/dashboard/);

  const results = await page.evaluate(async () => {
    const token = localStorage.getItem("access_token");

    if (!token) {
      throw new Error("Access token not found");
    }

    const scenarios = [
      {
        name: "No warehouse filter",
        endpoint: "/api/proxy/reports/dashboard/summary",
      },
      {
        name: "Midland warehouse only",
        endpoint: "/api/proxy/reports/dashboard/summary?warehouseIds=6",
      },
      {
        name: "All seven warehouses",
        endpoint:
          "/api/proxy/reports/dashboard/summary?warehouseIds=7,6,5,4,3,2,1",
      },
    ];

    const results = [];

    for (const scenario of scenarios) {
      const response = await fetch(scenario.endpoint, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const body = await response.json().catch(() => null);
      const data = body?.data;

      results.push({
        scenario: scenario.name,
        status: response.status,
        success: body?.success,
        message: body?.message ?? null,
        warehouseIds: data?.warehouseIds ?? null,
        orderStatuses: data?.statuses ?? null,
        assetTotals:
          data?.assetTrends?.map((trend: any) => ({
            range: trend.range,
            total: trend.total,
          })) ?? null,
        fillStatus: data?.fillStatus ?? null,
      });
    }

    return results;
  });

  console.log("\n========== DRIVER DASHBOARD WAREHOUSE FILTERING ==========");
  console.log(JSON.stringify(results, null, 2));
});
