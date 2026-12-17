import { test, expect, type Page } from "@playwright/test";
import { protectAssetEditRequests } from "../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });

type Role = "SuperAdmin" | "Admin" | "Branch Manager" | "Driver";

const authStates: Record<Role, string> = {
  SuperAdmin: "playwright/.auth/super-admin.json",
  Admin: "playwright/.auth/admin.json",
  "Branch Manager": "playwright/.auth/branch-manager.json",
  Driver: "playwright/.auth/driver.json",
};

const commonModules = [
  "Dashboard",
  "Assets",
  "Orders",
  "Trucks",
  "Returns",
  "Products",
  "Customers",
  "Vendors",
];

const managementModules = [
  "User Management",
  "Warehouses",
  "Rental Rates",
  "Reports",
];

async function openAuthenticatedDashboard(page: Page, role: Role) {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 30000 });
  await expect(
    page.getByRole("complementary").getByRole("button", {
      name: "Dashboard",
      exact: true,
    }),
  ).toBeVisible({ timeout: 30000 });
  console.log(`Authenticated using saved state: ${role}`);
}

async function safe(page: Page, role: Role, action: () => Promise<void>) {
  // Login and driver truck selection are handled by setup projects.
  // Protect the saved-state session before navigating.
  const blocked = await protectAssetEditRequests(page);

  try {
    await openAuthenticatedDashboard(page, role);
    await action();
  } finally {
    const unexpected = blocked.filter(
      (r) =>
        !(
          r.origin === "https://events.mapbox.com" &&
          r.endpoint === "/events/v2" &&
          r.method === "POST"
        ),
    );

    console.log(
      "UNEXPECTED WRITES:",
      unexpected.map(({ method, endpoint }) => ({
        method,
        endpoint,
      })),
    );

    expect.soft(unexpected).toHaveLength(0);
  }
}

async function verifySidebar(
  page: Page,
  allowed: string[],
  denied: string[] = [],
) {
  const sidebar = page.getByRole("complementary");

  for (const name of allowed) {
    await expect(
      sidebar.getByRole("button", {
        name,
        exact: true,
      }),
    ).toBeVisible();

    console.log(`ALLOWED: ${name}`);
  }

  for (const name of denied) {
    await expect(
      sidebar.getByRole("button", {
        name,
        exact: true,
      }),
    ).toBeHidden();

    console.log(`RESTRICTED: ${name}`);
  }
}

async function readApi(page: Page, endpoint: string) {
  const result = await page.evaluate(async (path) => {
    const token = localStorage.getItem("access_token");

    if (!token) {
      throw new Error("Access token unavailable");
    }

    const response = await fetch(path, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    const body = await response.json().catch(() => null);

    return {
      status: response.status,
      success: body?.success ?? null,
    };
  }, endpoint);

  console.log("API ACCESS:", endpoint, result);

  return result;
}

async function assertApi(page: Page, endpoint: string, expectedStatus: number) {
  const result = await readApi(page, endpoint);

  expect(result.status).toBe(expectedStatus);

  if (expectedStatus === 200) {
    expect(result.success).toBe(true);
  }
}

test.describe("SuperAdmin", () => {
  test.use({ storageState: authStates["SuperAdmin"] });

/**
 * Test ID: RBAC-01
 * Role: SuperAdmin
 * Module: RBAC
 * Objective: Verify RBAC-01 - SuperAdmin authorized sidebar using the explicit actions and assertions in this test.
 * Steps: Follow the RBAC-01 - SuperAdmin authorized sidebar flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
  test("RBAC-01 - SuperAdmin authorized sidebar", async ({ page }) => {
    await safe(page, "SuperAdmin", async () => {
      await verifySidebar(page, [...commonModules, ...managementModules]);
    });
  });
});

test.describe("Admin sidebar", () => {
  test.use({ storageState: authStates["Admin"] });

/**
 * Test ID: RBAC-02
 * Role: Admin
 * Module: RBAC
 * Objective: Verify RBAC-02 - Admin authorized sidebar using the explicit actions and assertions in this test.
 * Steps: Follow the RBAC-02 - Admin authorized sidebar flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
  test("RBAC-02 - Admin authorized sidebar", async ({ page }) => {
    await safe(page, "Admin", async () => {
      await verifySidebar(page, [...commonModules, ...managementModules]);
    });
  });
});

test.describe("Branch Manager", () => {
  test.use({ storageState: authStates["Branch Manager"] });

/**
 * Test ID: RBAC-03
 * Role: Branch Manager
 * Module: RBAC
 * Objective: Verify RBAC-03 - Branch Manager authorized sidebar using the explicit actions and assertions in this test.
 * Steps: Follow the RBAC-03 - Branch Manager authorized sidebar flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
  test("RBAC-03 - Branch Manager authorized sidebar", async ({ page }) => {
    await safe(page, "Branch Manager", async () => {
      await verifySidebar(page, commonModules);
    });
  });
});

test.describe("Driver", () => {
  test.use({ storageState: authStates["Driver"] });

/**
 * Test ID: RBAC-04
 * Role: Driver
 * Module: RBAC
 * Objective: Verify RBAC-04 - Driver restricted sidebar using the explicit actions and assertions in this test.
 * Steps: Follow the RBAC-04 - Driver restricted sidebar flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
  test("RBAC-04 - Driver restricted sidebar", async ({ page }) => {
    await safe(page, "Driver", async () => {
      await verifySidebar(page, commonModules, managementModules);
    });
  });

/**
 * Test ID: RBAC-05
 * Role: Driver
 * Module: RBAC
 * Objective: Verify RBAC-05 - Driver cannot access Users API using the explicit actions and assertions in this test.
 * Steps: Follow the RBAC-05 - Driver cannot access Users API flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
  test("RBAC-05 - Driver cannot access Users API", async ({ page }) => {
    await safe(page, "Driver", async () => {
      await assertApi(page, "/api/proxy/users?page=1&limit=20", 403);
    });
  });

/**
 * Test ID: RBAC-06
 * Role: Driver
 * Module: RBAC
 * Objective: Verify RBAC-06 - Driver cannot access Roles API using the explicit actions and assertions in this test.
 * Steps: Follow the RBAC-06 - Driver cannot access Roles API flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
  test("RBAC-06 - Driver cannot access Roles API", async ({ page }) => {
    await safe(page, "Driver", async () => {
      await assertApi(page, "/api/proxy/roles", 403);
    });
  });

/**
 * Test ID: RBAC-07
 * Role: Driver
 * Module: RBAC
 * Objective: Verify RBAC-07 - Driver cannot access inventory reports API using the explicit actions and assertions in this test.
 * Steps: Follow the RBAC-07 - Driver cannot access inventory reports API flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
  test("RBAC-07 - Driver cannot access inventory reports API", async ({
    page,
  }) => {
    await safe(page, "Driver", async () => {
      await assertApi(
        page,
        "/api/proxy/reports/asset-inventory?page=1&limit=20",
        403,
      );
    });
  });

/**
 * Test ID: RBAC-08
 * Role: Driver
 * Module: RBAC
 * Objective: Verify RBAC-08 - Driver can access Dashboard API using the explicit actions and assertions in this test.
 * Steps: Follow the RBAC-08 - Driver can access Dashboard API flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
  test("RBAC-08 - Driver can access Dashboard API", async ({ page }) => {
    await safe(page, "Driver", async () => {
      await assertApi(page, "/api/proxy/reports/dashboard/summary", 200);
    });
  });

/**
 * Test ID: RBAC-09
 * Role: Driver
 * Module: RBAC
 * Objective: Verify RBAC-09 - Driver permitted lookup APIs using the explicit actions and assertions in this test.
 * Steps: Follow the RBAC-09 - Driver permitted lookup APIs flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
  test("RBAC-09 - Driver permitted lookup APIs", async ({ page }) => {
    await safe(page, "Driver", async () => {
      for (const endpoint of [
        "/api/proxy/products?page=1&limit=100",
        "/api/proxy/warehouses?limit=100",
        "/api/proxy/asset-types?limit=100",
      ]) {
        await assertApi(page, endpoint, 200);
      }
    });
  });
});

test.describe("Admin APIs", () => {
  test.use({ storageState: authStates["Admin"] });

/**
 * Test ID: RBAC-10
 * Role: Admin
 * Module: RBAC
 * Objective: Verify RBAC-10 - Admin authorized management APIs using the explicit actions and assertions in this test.
 * Steps: Follow the RBAC-10 - Admin authorized management APIs flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
  test("RBAC-10 - Admin authorized management APIs", async ({ page }) => {
    await safe(page, "Admin", async () => {
      for (const endpoint of [
        "/api/proxy/users?page=1&limit=20",
        "/api/proxy/roles",
        "/api/proxy/reports/asset-inventory?page=1&limit=20",
      ]) {
        await assertApi(page, endpoint, 200);
      }
    });
  });
});
