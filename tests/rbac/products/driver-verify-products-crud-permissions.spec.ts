import { test, expect } from "../../../helpers/auth.fixture";

test.use({
  authRole: "driver",
});

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Driver
 * Module: RBAC
 * Objective: Verify verify Products CRUD permissions using the explicit actions and assertions in this test.
 * Steps: Follow the verify Products CRUD permissions flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Driver - verify Products CRUD permissions", async ({ page }) => {
  await page.goto("/dashboard");

  await expect(page).toHaveURL(/\/dashboard/);

  await expect(
    page.getByRole("button", {
      name: "Assets",
      exact: true,
    }),
  ).toBeVisible({ timeout: 15000 });

  await expect(
    page.getByRole("heading", {
      name: "Select Truck",
      exact: true,
    }),
  ).toBeHidden();

  console.log("Driver authenticated session reused successfully.");

  const result = await page.evaluate(async () => {
    const token = localStorage.getItem("access_token");

    if (!token) {
      throw new Error("Access token not found");
    }

    const headers = {
      Authorization: `Bearer ${token}`,
    };

    // Verify authenticated user role.
    const profileResponse = await fetch("/api/proxy/auth/me", {
      headers,
    });

    const profile = await profileResponse.json();

    // Verify Driver READ permission.
    const readResponse = await fetch("/api/proxy/products?page=1&limit=20", {
      headers,
    });

    return {
      profileStatus: profileResponse.status,
      role: profile.data?.role?.code,
      readStatus: readResponse.status,
    };
  });

  console.log("\n========== DRIVER PRODUCTS CRUD ==========");
  console.log(JSON.stringify(result, null, 2));

  expect(result.profileStatus).toBe(200);
  expect(result.role).toBe("DRIVER");
  expect(result.readStatus).toBe(200);

  console.log("Products READ permission: PASSED");

  test.info().annotations.push({
    type: "coverage-gap",
    description:
      "Backend CREATE, UPDATE and DELETE authorization " +
      "require confirmed API contracts and controlled test data.",
  });

  console.log("Products CREATE permission: NOT VERIFIED");
  console.log("Products UPDATE permission: NOT VERIFIED");
  console.log("Products DELETE permission: NOT VERIFIED");
});
