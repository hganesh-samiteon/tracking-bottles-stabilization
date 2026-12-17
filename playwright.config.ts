import { defineConfig, devices } from "@playwright/test";
import "dotenv/config";

export default defineConfig({
  testDir: "./tests",

  fullyParallel: false,

  forbidOnly: !!process.env.CI,

  retries: process.env.CI ? 2 : 0,

  workers: 1,

  reporter: "html",

  use: {
    baseURL: "https://bighorn-bottling.vercel.app",

    trace: "on-first-retry",

    screenshot: "only-on-failure",

    video: "retain-on-failure",
  },

  projects: [
    {
      name: "admin-setup",

      testMatch: /auth\.setup\.ts$/,

      grep: /Authenticate Admin$/,
      retries: 0,
    },

    {
      name: "authenticated-bulk-upload",

      testMatch: "**/assets/bulk-upload/**/*.spec.ts",

      use: {
        ...devices["Desktop Chrome"],
        storageState: "playwright/.auth/admin.json",
      },

      dependencies: ["admin-setup"],
    },

    ...[
      ["branch-manager-setup", /Authenticate Branch Manager$/],
      ["driver-setup", /Authenticate Driver$/],
      ["super-admin-setup", /Authenticate SuperAdmin$/],
    ].map(([name, grep]) => ({
      name: name as string,
      testMatch: /auth\.setup\.ts$/,
      grep: grep as RegExp,
      retries: 0,
    })),
    {
      name: "authentication",
      testMatch: "**/auth/login/**/*.spec.ts",
      retries: 0,
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "framework-examples",
      testMatch: "**/smoke/example.spec.ts",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "diagnostics",
      testMatch: "**/diagnostics/**/*.spec.ts",
      grep: /@diagnostic/,
      use: {
        ...devices["Desktop Chrome"],
        storageState: "playwright/.auth/admin.json",
      },
      dependencies: ["admin-setup", "super-admin-setup"],
    },
    // Existing tests with manual login
    // Functional tests using role-based authentication fixtures
    {
      name: "chromium",

      testIgnore: [
        "**/auth.setup.ts",
        "**/auth/login/**/*.spec.ts",
        "**/smoke/example.spec.ts",
        "**/*.authenticated.spec.ts",
        "**/assets/single-cylinder/**/*.spec.ts",
        "**/assets/pallet/**/*.spec.ts",
        "**/assets/bulk-upload/**/*.spec.ts",
        "**/diagnostics/**/*.spec.ts",
      ],

      use: {
        ...devices["Desktop Chrome"],
      },

      dependencies: [
        "admin-setup",
        "branch-manager-setup",
        "driver-setup",
        "super-admin-setup",
      ],
    },

    // Admin authenticated functional tests
    {
      name: "authenticated-admin",

      testMatch: "**/*.authenticated.spec.ts",
      testIgnore: [
        "**/assets/single-cylinder/**/*.spec.ts",
        "**/diagnostics/**/*.spec.ts",
      ],

      use: {
        ...devices["Desktop Chrome"],

        storageState: "playwright/.auth/admin.json",
      },

      dependencies: ["admin-setup"],
    },
    {
      name: "authenticated-single-cylinder",

      testMatch: "**/assets/single-cylinder/**/*.spec.ts",

      use: {
        ...devices["Desktop Chrome"],

        storageState: "playwright/.auth/admin.json",
      },

      dependencies: ["admin-setup"],
    },

    {
      name: "authenticated-pallet",

      testMatch: "**/assets/pallet/**/*.spec.ts",

      use: {
        ...devices["Desktop Chrome"],
        storageState: "playwright/.auth/admin.json",
      },

      dependencies: ["admin-setup"],
    },
  ],
});
