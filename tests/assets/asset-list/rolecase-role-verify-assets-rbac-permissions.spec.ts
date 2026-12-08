import { test, expect, type AuthRole } from "../../../helpers/auth.fixture";

const assetRoleCases: {
  role: string;
  authRole: AuthRole;
  canCreate: boolean;
  canUpdate: boolean;
}[] = [
  {
    role: "Admin",
    authRole: "admin",
    canCreate: true,
    canUpdate: true,
  },
  {
    role: "Branch Manager",
    authRole: "branchManager",
    canCreate: true,
    canUpdate: true,
  },
  {
    role: "Driver",
    authRole: "driver",
    canCreate: true,
    canUpdate: false,
  },
];

for (const roleCase of assetRoleCases) {
  test.describe(`${roleCase.role} Assets RBAC`, () => {
    test.use({ authRole: roleCase.authRole });

    test(`${roleCase.role} - verify Assets RBAC permissions`, async ({
      page,
    }) => {
      await page.goto("/dashboard");
      await expect(page).toHaveURL(/\/dashboard/);

      await expect(
        page.getByRole("button", { name: "Assets", exact: true }),
      ).toBeVisible({ timeout: 15000 });

      if (roleCase.authRole === "driver") {
        await expect(
          page.getByRole("heading", { name: "Select Truck", exact: true }),
        ).toBeHidden();
      }

      console.log(
        `${roleCase.role} authenticated session reused successfully.`,
      );

      const assetsResponsePromise = page.waitForResponse(
        (response) =>
          new URL(response.url()).pathname === "/api/proxy/assets" &&
          response.request().method() === "GET",
      );

      await page
        .getByRole("button", {
          name: "Assets",
          exact: true,
        })
        .click();

      const response = await assetsResponsePromise;

      expect(response.status()).toBe(200);

      await expect(page).toHaveURL(/section=Assets/);

      const table = page.getByRole("table");

      await expect(table).toBeVisible();

      // Validate table headers
      const expectedHeaders = [
        "Serial Number",
        "Barcode",
        "Branch",
        "Type",
        "Product Code",
        "Ownership",
        "Filled Status",
        "Asset Status",
        "Asset State",
      ];

      for (const header of expectedHeaders) {
        await expect(
          table.getByRole("columnheader", {
            name: header,
            exact: true,
          }),
        ).toBeVisible();
      }

      console.log(
        `\n========== ${roleCase.role.toUpperCase()} ASSETS RBAC ==========`,
      );

      console.log("API Status:", response.status());

      console.log("Table rows:", await table.locator("tbody tr").count());

      // Validate create permission
      const addAssetButton = page.getByRole("button", {
        name: "Add Asset",
        exact: true,
      });

      console.log("Expected Create Permission:", roleCase.canCreate);

      await expect(addAssetButton).toBeVisible();
      await expect(addAssetButton).toBeEnabled();

      console.log("Add Asset Enabled:", await addAssetButton.isEnabled());

      // Locate edit buttons using pencil icons
      const editButtons = table.getByRole("button").filter({
        has: page.locator("svg.lucide-pencil"),
      });

      // Confirm actual asset records are available
      await expect(
        table.locator("tbody tr").first().locator("td").nth(1),
      ).toBeVisible();

      console.log("Expected Update Permission:", roleCase.canUpdate);

      if (roleCase.canUpdate) {
        await expect(editButtons.first()).toBeVisible();
      }

      const editCount = await editButtons.count();

      console.log("Edit buttons found:", editCount);

      for (let i = 0; i < editCount; i++) {
        const editButton = editButtons.nth(i);

        console.log(
          `Edit button ${i + 1} enabled:`,
          await editButton.isEnabled(),
        );

        if (roleCase.canUpdate) {
          await expect(editButton).toBeEnabled();
        } else {
          await expect(editButton).toBeDisabled();
        }
      }

      // Inspect barcode action
      const barcodeButtons = table.getByRole("button").filter({
        has: page.locator("svg.lucide-barcode"),
      });

      console.log("Barcode buttons found:", await barcodeButtons.count());

      console.log("Assets RBAC validation: PASSED");
    });
  });
}
