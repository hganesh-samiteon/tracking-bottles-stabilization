import { test as base, expect } from "@playwright/test";
import { existsSync } from "node:fs";

const authFiles = {
  admin: "playwright/.auth/admin.json",
  branchManager: "playwright/.auth/branch-manager.json",
  driver: "playwright/.auth/driver.json",
  superAdmin: "playwright/.auth/super-admin.json",
} as const;

export type AuthRole = keyof typeof authFiles;

type AuthOptions = {
  authRole: AuthRole | undefined;
};

export const test = base.extend<AuthOptions>({
  authRole: [undefined, { option: true }],

  storageState: async ({ authRole, storageState }, use) => {
    // Preserve project configuration if no role is specified.
    if (!authRole) {
      await use(storageState);
      return;
    }

    const authFile = authFiles[authRole];

    if (!existsSync(authFile)) {
      throw new Error(
        `Authentication state missing for ${authRole}: ${authFile}. ` +
          "Run the corresponding authentication setup project first.",
      );
    }

    await use(authFile);
  },
});

export { expect };
