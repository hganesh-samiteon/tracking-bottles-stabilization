import { test, expect } from "../../helpers/auth.fixture";
import { type Page } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

interface RbacPermission {
  module: string;
  create: boolean;
  read: boolean;
  update: boolean;
  delete: boolean;
}

interface RbacRoleSuccess {
  role: string;
  roleId: number;
  permissions: RbacPermission[];
}

interface RbacRoleError {
  role: string;
  error: string;
}

type RbacRoleResult = RbacRoleSuccess | RbacRoleError;

async function extractAllRolePermissions(page: Page) {
  console.log("\n========== COMPLETE RBAC MATRIX ==========");

  const result = (await page.evaluate(async () => {
    const token = localStorage.getItem("access_token");

    if (!token) {
      throw new Error("Access token not found");
    }

    const headers = {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };

    // Fetch roles available to the logged-in account
    const rolesResponse = await fetch("/api/proxy/roles", {
      headers,
    });

    if (!rolesResponse.ok) {
      throw new Error(`Roles API failed: ${rolesResponse.status}`);
    }

    const rolesPayload = await rolesResponse.json();
    const roles = rolesPayload.data;

    const matrix = [];

    // Fetch permissions for every role
    for (const role of roles) {
      const response = await fetch(`/api/proxy/roles/${role.id}/permissions`, {
        headers,
      });

      if (!response.ok) {
        matrix.push({
          role: role.name,
          error: `HTTP ${response.status}`,
        });
        continue;
      }

      const payload = await response.json();

      matrix.push({
        role: role.name,
        roleId: role.id,
        permissions: payload.data.permissions,
      });
    }

    return matrix;
  })) as RbacRoleResult[];

  const outputDirectory = path.join(process.cwd(), 'test-results');

  await mkdir(outputDirectory, { recursive: true });

  const reportPath = path.join(
    outputDirectory,
    'rbac-matrix.json'
  );

  await writeFile(
    reportPath,
    JSON.stringify(result, null, 2),
    'utf-8'
  );

  console.log(`\nRBAC report saved: ${reportPath}`);

  // Compare permissions across all roles

  const modules = [
    ...new Set(
      result.flatMap((role) =>
        "permissions" in role
          ? role.permissions.map((permission) => permission.module)
          : []
      )
    ),
  ];

  const differences = [];

  for (const module of modules) {
    const rolePermissions = result.map((role) => {
      const permission =
        "permissions" in role
          ? role.permissions.find((item) => item.module === module)
          : undefined;

      return {
        Role: role.role,
        Create: permission?.create ?? false,
        Read: permission?.read ?? false,
        Update: permission?.update ?? false,
        Delete: permission?.delete ?? false,
      };
    });

    const uniquePermissionSets = new Set(
      rolePermissions.map((permission) =>
        [
          permission.Create,
          permission.Read,
          permission.Update,
          permission.Delete,
        ].join('-')
      )
    );

    if (uniquePermissionSets.size > 1) {
      differences.push({
        Module: module,
        Permissions: rolePermissions,
      });
    }
  }

  console.log('\n========== RBAC PERMISSION DIFFERENCES ==========');

  for (const difference of differences) {
    console.log(`\nModule: ${difference.Module}`);
    console.table(difference.Permissions);
  }

  console.log(`\nModules with different permissions: ${differences.length}`);

  for (const role of result) {
    console.log(`\n========== ${role.role} ==========`);

    if ("error" in role) {
      console.log("ERROR:", role.error);
      continue;
    }

    const permissions = role.permissions.map((permission) => ({
      Module: permission.module,
      Create: permission.create ? "YES" : "NO",
      Read: permission.read ? "YES" : "NO",
      Update: permission.update ? "YES" : "NO",
      Delete: permission.delete ? "YES" : "NO",
    }));

    console.table(permissions);
  }

  console.log("\n========== END RBAC MATRIX ==========");
}

async function inspectPermissionsThroughUI(page: Page) {
  console.log("\n========== LOCAL STORAGE INSPECTION ==========");

  const storageKeys = await page.evaluate(() => Object.keys(localStorage));

  console.log("Local storage keys:", storageKeys);

  console.log("========== END STORAGE INSPECTION ==========");
}

async function inspectRolePermissions(page: Page, role: string) {
  console.log(`\n========== ${role} PERMISSIONS ==========`);

  const roleRow = page.getByRole("row").filter({ hasText: role });

  const permissionsButton = roleRow.getByRole("button", {
    name: "Permissions",
  });

  await expect(permissionsButton).toBeVisible();

  // Open the role's permission details
  await permissionsButton.click();

  await page.waitForTimeout(1500);

  // Inspect common dialog and overlay containers
  const overlays = page.locator(
    '[role="dialog"], [data-slot="dialog-content"], [data-slot="sheet-content"]',
  );

  const overlayCount = await overlays.count();

  if (overlayCount > 0) {
    const overlay = overlays.last();

    console.log("PERMISSION DETAILS:");
    console.log(await overlay.innerText());

    console.log("\nPERMISSION CONTROLS:");

    const controls = await overlay
      .locator('input, [role="checkbox"], [role="switch"], button')
      .evaluateAll((elements) =>
        elements.map((element) => ({
          tag: element.tagName,
          text: element.textContent?.trim(),
          type: element.getAttribute("type"),
          role: element.getAttribute("role"),
          checked: (element as HTMLInputElement).checked,
          ariaLabel: element.getAttribute("aria-label"),
          disabled: (element as HTMLButtonElement).disabled,
        })),
      );

    console.log(JSON.stringify(controls, null, 2));
  } else {
    console.log("No dialog detected.");
    console.log(
      "PAGE CONTENT:",
      (await page.locator("body").innerText()).slice(-5000),
    );
  }

  // Close the details without changing anything
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);

  console.log(`========== END ${role} ==========\n`);
}

async function inspectRBAC(
  page: Page,
  role: string,
) {
  console.log(`\n========== ${role} API INSPECTION ==========\n`);

  const apiResponses: string[] = [];
  const failedRequests: string[] = [];
  const consoleErrors: string[] = [];

  // Capture API responses
  page.on("response", async (response) => {
    const request = response.request();
    const type = request.resourceType();
    const url = response.url();

    if (type === "xhr" || type === "fetch") {
      const status = response.status();

      apiResponses.push(`${request.method()} ${status} ${url}`);

      if (/role|permission|module/i.test(url)) {
        let body = "";

        try {
          body = await response.text();
        } catch {
          body = "Unable to read response body";
        }

        console.log("\n--- ROLE/PERMISSION/MODULE API RESPONSE ---");
        console.log("URL:", url);
        console.log("Status:", status);
        console.log("Response:", body.slice(0, 3000));
      }
    }
  });

  // Capture failed requests
  page.on("requestfailed", (request) => {
    failedRequests.push(
      `${request.method()} ${request.url()} - ${request.failure()?.errorText}`,
    );
  });

  // Capture browser console errors
  page.on("console", (message) => {
    if (message.type() === "error") {
      consoleErrors.push(message.text());
    }
  });

  // Reuse the role-specific authenticated session.
  await page.goto("/dashboard");

  await expect(page).toHaveURL(/\/dashboard/, {
    timeout: 15000,
  });

  await expect(page.getByText("User Management", { exact: true })).toBeVisible({
    timeout: 20000,
  });

  console.log(
    `${role} authenticated session reused successfully.`,
  );

  await extractAllRolePermissions(page);
  await inspectPermissionsThroughUI(page);

  await page.getByText("User Management", { exact: true }).click();

  await page.getByRole("button", { name: "Roles" }).click();

  await expect(page.getByRole("heading", { name: "Roles" })).toBeVisible();

  // Allow API requests and UI rendering to complete
  await page.waitForTimeout(8000);

  console.log("\n========== CURRENT PAGE CONTENT ==========");
  console.log((await page.locator("body").innerText()).slice(0, 5000));

  // Inspect permission elements and surrounding role cards
  console.log("\n========== PERMISSION UI STRUCTURE ==========");

  const permissionElements = await page
    .getByText("Permissions", { exact: true })
    .evaluateAll((elements) =>
      elements.map((element, index) => {
        let current: Element | null = element;

        // Move up three levels to inspect the surrounding role card
        for (let i = 0; i < 3; i++) {
          current = current?.parentElement ?? null;
        }

        return {
          index,
          element: element.outerHTML,
          surroundingHTML: current?.outerHTML.slice(0, 4000),
        };
      }),
    );

  console.log(
    "PERMISSION ELEMENTS:",
    JSON.stringify(permissionElements, null, 2),
  );

  // Inspect all buttons
  const buttons = await page.locator("button").evaluateAll((elements) =>
    elements.map((element) => ({
      text: element.textContent?.trim(),
      ariaLabel: element.getAttribute("aria-label"),
      title: element.getAttribute("title"),
      expanded: element.getAttribute("aria-expanded"),
      disabled: (element as HTMLButtonElement).disabled,
    })),
  );

  console.log("\nBUTTONS:", JSON.stringify(buttons, null, 2));

  // Inspect checkboxes, switches, and other form controls
  const controls = await page
    .locator('input, [role="checkbox"], [role="switch"], select')
    .evaluateAll((elements) =>
      elements.map((element) => ({
        tag: element.tagName,
        type: element.getAttribute("type"),
        role: element.getAttribute("role"),
        name: element.getAttribute("name"),
        checked: (element as HTMLInputElement).checked,
        text: element.textContent?.trim(),
        ariaLabel: element.getAttribute("aria-label"),
      })),
    );

  console.log("\nFORM CONTROLS:", JSON.stringify(controls, null, 2));

  console.log("\n========== API RESPONSES ==========");
  console.log(apiResponses.join("\n") || "No API responses captured");

  console.log("\n========== FAILED REQUESTS ==========");
  console.log(failedRequests.join("\n") || "No failed requests");

  console.log("\n========== BROWSER CONSOLE ERRORS ==========");
  console.log(consoleErrors.join("\n") || "No console errors");

  console.log(`\n========== END ${role} ==========\n`);
}

// SuperAdmin RBAC inspection using saved authentication.
test.describe("SuperAdmin RBAC", () => {
  test.use({
    authRole: "superAdmin",
  });

  test("Inspect SuperAdmin Roles API", async ({ page }) => {
    await inspectRBAC(page, "SuperAdmin");
  });
});

// Admin RBAC inspection using saved authentication.
test.describe("Admin RBAC", () => {
  test.use({
    authRole: "admin",
  });

  test("Inspect Admin Roles API", async ({ page }) => {
    await inspectRBAC(page, "Admin");
  });
});
