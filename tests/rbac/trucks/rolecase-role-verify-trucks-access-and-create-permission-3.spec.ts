import { test, expect, type AuthRole } from "../../../helpers/auth.fixture";
import type { Page } from "@playwright/test";

const truckRoleCases: {
  role: string;
  authRole: AuthRole;
  canCreate: boolean;
}[] = [
  {
    role: "Admin",
    authRole: "admin",
    canCreate: true,
  },
  {
    role: "Branch Manager",
    authRole: "branchManager",
    canCreate: true,
  },
  {
    role: "Driver",
    authRole: "driver",
    canCreate: false,
  },
];

async function openAuthenticatedDashboard(page: Page, role: string) {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(
    page.getByRole("button", { name: "Assets", exact: true }),
  ).toBeVisible({ timeout: 15000 });
  if (role === "Driver") {
    await expect(
      page.getByRole("heading", { name: "Select Truck", exact: true }),
    ).toBeHidden();
  }
  console.log(`${role} authenticated session reused successfully.`);
}

for (const roleCase of truckRoleCases) {
  test.describe(`${roleCase.role} Trucks access`, () => {
    test.use({ authRole: roleCase.authRole });

/**
 * Test ID: Each scenario's original ID appears in its generated title and source data
 * Role: Parameterized; each case uses the role stated by its scenario data (Admin, Branch Manager, Driver)
 * Module: RBAC
 * Objective: Exercise each generated case using its scenario data while preserving the original ID, role, inputs, and assertions.
 * Steps: Apply each scenario data record's role, identifier, description, and inputs to the shared test flow.
 * Expected Result: Each generated case satisfies the assertions for its declared scenario data; an intercepted request does not imply persistence.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
    test(`${roleCase.role} - verify Trucks access and create permission`, async ({
      page,
    }) => {
      await openAuthenticatedDashboard(page, roleCase.role);

      const trucksResponsePromise = page.waitForResponse((response) => {
        const url = new URL(response.url());

        return (
          url.pathname === "/api/proxy/trucks" &&
          response.request().method() === "GET"
        );
      });

      await page
        .getByRole("button", {
          name: "Trucks",
          exact: true,
        })
        .click();

      const response = await trucksResponsePromise;

      await expect(page).toHaveURL(/section=Trucks/);

      expect(response.status()).toBe(200);

      const table = page.getByRole("table");

      await expect(table).toBeVisible();

      const expectedHeaders = [
        "Truck Number",
        "Branch",
        "Make / Model / Year",
        "Plate Number",
        "Status",
      ];

      for (const header of expectedHeaders) {
        await expect(
          table.getByRole("columnheader", {
            name: header,
            exact: true,
          }),
        ).toBeVisible();
      }

      const addTruckButton = page.getByRole("button", {
        name: "Add Truck",
        exact: true,
      });

      console.log(
        `\n========== ${roleCase.role.toUpperCase()} TRUCKS RBAC ==========`,
      );

      console.log("API Status:", response.status());

      console.log(
        "Table headers:",
        await table.getByRole("columnheader").allTextContents(),
      );

      console.log("Visible rows:", await table.locator("tbody tr").count());

      console.log("Expected Create Permission:", roleCase.canCreate);

      console.log("Add Truck Visible:", await addTruckButton.isVisible());

      console.log("Add Truck Enabled:", await addTruckButton.isEnabled());

      // Verify create permission
      if (roleCase.canCreate) {
        await expect(addTruckButton).toBeVisible();
        await expect(addTruckButton).toBeEnabled();
      } else {
        await expect(addTruckButton).toBeVisible();
        await expect(addTruckButton).toBeDisabled();
      }
    });
  });
}

for (const roleCase of truckRoleCases) {
  test.describe(`${roleCase.role} Truck row actions`, () => {
    test.use({ authRole: roleCase.authRole });

/**
 * Test ID: Each scenario's original ID appears in its generated title and source data
 * Role: Parameterized; each case uses the role stated by its scenario data (Admin, Branch Manager, Driver)
 * Module: RBAC
 * Objective: Exercise each generated case using its scenario data while preserving the original ID, role, inputs, and assertions.
 * Steps: Apply each scenario data record's role, identifier, description, and inputs to the shared test flow.
 * Expected Result: Each generated case satisfies the assertions for its declared scenario data; an intercepted request does not imply persistence.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
    test(`${roleCase.role} - inspect Truck row actions`, async ({ page }) => {
      await openAuthenticatedDashboard(page, roleCase.role);

      const trucksResponsePromise = page.waitForResponse((response) => {
        const url = new URL(response.url());

        return (
          url.pathname === "/api/proxy/trucks" &&
          response.request().method() === "GET"
        );
      });

      await page
        .getByRole("button", {
          name: "Trucks",
          exact: true,
        })
        .click();

      const response = await trucksResponsePromise;

      expect(response.status()).toBe(200);

      const table = page.getByRole("table");

      await expect(table).toBeVisible();

      await expect(
        table.getByRole("columnheader", {
          name: "Truck Number",
          exact: true,
        }),
      ).toBeVisible();

      console.log(
        `\n========== ${roleCase.role.toUpperCase()} TRUCK ACTIONS ==========`,
      );

      const rows = table.locator("tbody tr");

      await expect(rows.first()).toBeVisible();

      console.log("Total rows:", await rows.count());

      const rowActions = await rows.evaluateAll((elements) =>
        elements.map((row) => ({
          truckNumber: row.querySelector("td")?.textContent?.trim(),

          actions: Array.from(
            row.querySelectorAll('button, [role="button"], [role="menuitem"]'),
          ).map((element) => ({
            text: element.textContent?.trim(),
            ariaLabel: element.getAttribute("aria-label"),
            title: element.getAttribute("title"),
            disabled:
              element.matches(":disabled") ||
              element.getAttribute("aria-disabled") === "true" ||
              element.hasAttribute("data-disabled"),
            hasPopup: element.getAttribute("aria-haspopup"),
            dataState: element.getAttribute("data-state"),
            icons: Array.from(element.querySelectorAll("svg")).map((svg) =>
              svg.getAttribute("class"),
            ),
          })),
        })),
      );

      console.log(JSON.stringify(rowActions, null, 2));

      console.log("\n========== STATUS ACTIONS ==========");

      const statusActions = page.getByRole("button", {
        name: /mark in transit|mark as available/i,
      });

      const statusDetails = await statusActions.evaluateAll((elements) =>
        elements.map((element) => ({
          text: element.textContent?.trim(),
          disabled:
            element.matches(":disabled") ||
            element.getAttribute("aria-disabled") === "true",
          title: element.getAttribute("title"),
        })),
      );

      console.table(statusDetails);
    });
  });
}

for (const roleCase of truckRoleCases) {
  test.describe(`${roleCase.role} Truck status permissions`, () => {
    test.use({ authRole: roleCase.authRole });

/**
 * Test ID: Each scenario's original ID appears in its generated title and source data
 * Role: Parameterized; each case uses the role stated by its scenario data (Admin, Branch Manager, Driver)
 * Module: RBAC
 * Objective: Exercise each generated case using its scenario data while preserving the original ID, role, inputs, and assertions.
 * Steps: Apply each scenario data record's role, identifier, description, and inputs to the shared test flow.
 * Expected Result: Each generated case satisfies the assertions for its declared scenario data; an intercepted request does not imply persistence.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
    test(`${roleCase.role} - verify Truck status update permissions`, async ({
      page,
    }) => {
      await openAuthenticatedDashboard(page, roleCase.role);

      const responsePromise = page.waitForResponse(
        (response) =>
          new URL(response.url()).pathname === "/api/proxy/trucks" &&
          response.request().method() === "GET",
      );

      await page
        .getByRole("button", {
          name: "Trucks",
          exact: true,
        })
        .click();

      const response = await responsePromise;

      expect(response.status()).toBe(200);

      await expect(page.getByRole("table")).toBeVisible();

      const canUpdate = roleCase.role !== "Driver";

      const statusActions = ["Mark In Transit", "Mark as Available"];

      console.log(
        `\n========== ${roleCase.role.toUpperCase()} STATUS PERMISSIONS ==========`,
      );

      for (const action of statusActions) {
        const buttons = page.getByRole("button", {
          name: action,
          exact: true,
        });

        await expect(buttons.first()).toBeVisible();

        const count = await buttons.count();

        for (let i = 0; i < count; i++) {
          const button = buttons.nth(i);

          if (canUpdate) {
            await expect(button).toBeEnabled();
          } else {
            await expect(button).toBeDisabled();
          }

          console.log(`${action} - Enabled: ${await button.isEnabled()}`);
        }
      }

      console.log("Status permission validation: PASSED");
    });
  });
}
